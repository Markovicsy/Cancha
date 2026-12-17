// Reglas de negocio puras: no dependen de React ni de las pantallas.
import type { BaseDatos, ClienteVista, Promocion, Reserva } from "@/types";
import { aHora, aMinutos, ahoraISO, calcularHoras, hoyISO } from "@/utils";

export const clientesVista = (bd: BaseDatos): ClienteVista[] =>
  bd.clientes.map((c) => {
    const u = bd.usuarios.find((x) => x.idUsuario === c.idUsuario);
    return { ...c, nombre: u?.nombre ?? "—", email: u?.email ?? "", activo: u?.activo ?? false, tieneAcceso: !!u?.claveHash };
  });

type BaseLiquidacion = Pick<Reserva, "precioHora" | "horaInicio" | "horaFin" | "servicios" | "descuentoPct">;

/** Liquidación automática. Los precios de lista ya incluyen IVA. */
export const liquidar = (r: BaseLiquidacion, ivaPct: number) => {
  const horas = calcularHoras(r.horaInicio, r.horaFin);
  const cancha = Math.round(r.precioHora * horas);
  const extras = r.servicios.reduce((s, x) => s + x.cantidad * x.precioUnitario, 0);
  const subtotal = cancha + extras;
  const descuento = Math.round((subtotal * r.descuentoPct) / 100);
  const total = subtotal - descuento;
  const neto = Math.round(total / (1 + ivaPct / 100));
  return { horas, cancha, extras, subtotal, descuento, total, neto, iva: total - neto };
};

export const horarioDe = (bd: BaseDatos, fecha: string) =>
  bd.horarios.find((h) => h.dia === new Date(`${fecha}T12:00:00`).getDay());

/** Horas en punto en las que se puede empezar un turno ese día */
export const horasDeInicio = (bd: BaseDatos, fecha: string): string[] => {
  const h = horarioDe(bd, fecha);
  if (!h?.abierto) return [];
  const horas: string[] = [];
  for (let m = aMinutos(h.apertura); m + 60 <= aMinutos(h.cierre); m += 60) horas.push(aHora(m));
  return horas;
};

export const reservaEnConflicto = (
  bd: BaseDatos, idCancha: number, fecha: string, inicio: string, fin: string, excluir?: number
): Reserva | undefined =>
  bd.reservas.find(
    (r) =>
      r.idCancha === idCancha && r.fecha === fecha && r.estado !== "Cancelada" && r.idReserva !== excluir &&
      r.horaInicio < fin && inicio < r.horaFin
  );

/** Devuelve el motivo por el que el turno no se puede tomar, o null si está libre */
export const problemaDelTurno = (
  bd: BaseDatos, idCancha: number, fecha: string, inicio: string, fin: string, excluir?: number
): string | null => {
  const cancha = bd.canchas.find((c) => c.idCancha === idCancha);
  if (!cancha) return "Elegí una cancha.";
  if (cancha.estado !== "Activa") return `${cancha.nombre} no está habilitada para reservas.`;
  if (!fecha || !inicio || !fin) return "Elegí fecha y horario.";
  if (fin <= inicio) return "La hora de fin tiene que ser posterior al inicio.";
  if (`${fecha}T${inicio}` <= ahoraISO()) return "Ese horario ya pasó.";
  const h = horarioDe(bd, fecha);
  if (!h?.abierto) return "El complejo está cerrado ese día.";
  if (inicio < h.apertura || fin > h.cierre) return `El horario de atención es de ${h.apertura} a ${h.cierre}.`;
  if (reservaEnConflicto(bd, idCancha, fecha, inicio, fin, excluir)) return "Ese horario ya está reservado.";
  return null;
};

export const iniciosLibres = (bd: BaseDatos, idCancha: number, fecha: string): string[] =>
  horasDeInicio(bd, fecha).filter((h) => !problemaDelTurno(bd, idCancha, fecha, h, aHora(aMinutos(h) + 60)));

export const promocionVigente = (bd: BaseDatos, codigo: string): Promocion | undefined => {
  const hoy = hoyISO();
  return bd.promociones.find(
    (p) => p.codigo === codigo.trim().toUpperCase() && p.activa && p.desde <= hoy && hoy <= p.hasta
  );
};

export const yaEmpezo = (r: Reserva): boolean => `${r.fecha}T${r.horaInicio}` <= ahoraISO();

/** Porcentaje a devolver según la anticipación con la que cancela el cliente */
export const porcentajeReembolso = (bd: BaseDatos, r: Reserva): number => {
  const horas = (new Date(`${r.fecha}T${r.horaInicio}`).getTime() - Date.now()) / 3_600_000;
  if (horas <= 0) return 0;
  return horas >= bd.complejo.horasCancelacion ? 100 : bd.complejo.reembolsoTardioPct;
};

/** Reúne todo lo relacionado con una reserva */
export const detalleReserva = (bd: BaseDatos, r: Reserva) => {
  const cancha = bd.canchas.find((c) => c.idCancha === r.idCancha);
  const pago = bd.pagos.find((p) => p.idReserva === r.idReserva);
  const comprobante = pago && bd.comprobantes.find((c) => c.idPago === pago.idPago);
  return {
    reserva: r,
    cancha,
    deporte: bd.deportes.find((d) => d.idDeporte === cancha?.idDeporte),
    cliente: clientesVista(bd).find((c) => c.idCliente === r.idCliente),
    pago,
    comprobante,
    reembolso: pago && bd.reembolsos.find((x) => x.idPago === pago.idPago),
    promocion: bd.promociones.find((p) => p.idPromocion === r.idPromocion),
    historial: bd.historial.filter((h) => h.idReserva === r.idReserva),
    total: pago?.monto ?? 0,
  };
};
export type DetalleReserva = ReturnType<typeof detalleReserva>;

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { crearDatosIniciales } from "@/data";
import { clientesVista, horarioDe, liquidar, porcentajeReembolso, problemaDelTurno, promocionVigente, yaEmpezo } from "@/logica";
import type {
  BaseDatos, Cancha, Complejo, DatosCliente, DatosReserva, Deporte, EstadoReserva, HorarioAtencion,
  Promocion, Reserva, Resultado, Servicio, Usuario,
} from "@/types";
import { ahoraISO, codigoReserva, emailValido, hashClave, hoyISO, normalizar, siguienteId } from "@/utils";

const CLAVE_BD = "canchapro-bd-v2";
const CLAVE_SESION = "canchapro-sesion";

const ok = (mensaje: string, id?: number): Resultado => ({ ok: true, mensaje, id });
const error = (mensaje: string): Resultado => ({ ok: false, mensaje });

const leerBD = (): BaseDatos => {
  try {
    const guardado = localStorage.getItem(CLAVE_BD);
    localStorage.removeItem("canchapro-bd-v1"); // versión anterior, en pesos
    if (guardado) return JSON.parse(guardado) as BaseDatos;
  } catch {
    /* sin almacenamiento: se trabaja en memoria */
  }
  return crearDatosIniciales();
};
const leerSesion = (): number | null => {
  try {
    return Number(sessionStorage.getItem(CLAVE_SESION)) || null;
  } catch {
    return null;
  }
};

export interface Aviso { id: number; ok: boolean; texto: string }

function useCrearStore() {
  const [bd, setBd] = useState<BaseDatos>(leerBD);
  const [idSesion, setIdSesion] = useState<number | null>(leerSesion);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  // Siempre tiene la última versión, aunque dos acciones ocurran antes de volver a dibujar
  const actual = useRef(bd);
  const sesion = useRef(idSesion);
  const nroAviso = useRef(0);

  const guardar = useCallback((nueva: BaseDatos) => {
    actual.current = nueva;
    setBd(nueva);
    try {
      localStorage.setItem(CLAVE_BD, JSON.stringify(nueva));
    } catch {
      /* sin almacenamiento */
    }
  }, []);

  // Mantiene sincronizadas dos pestañas (por ejemplo, cliente en una y administrador en otra)
  useEffect(() => {
    const alCambiar = (e: StorageEvent) => {
      if (e.key !== CLAVE_BD || !e.newValue) return;
      actual.current = JSON.parse(e.newValue) as BaseDatos;
      setBd(actual.current);
    };
    window.addEventListener("storage", alCambiar);
    return () => window.removeEventListener("storage", alCambiar);
  }, []);

  const acciones = useMemo(() => {
    const avisar = (r: Resultado): Resultado => {
      const id = ++nroAviso.current;
      setAvisos((a) => [...a.slice(-2), { id, ok: r.ok, texto: r.mensaje }]);
      setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), r.ok ? 4000 : 6000);
      return r;
    };
    const abrirSesion = (id: number | null) => {
      sesion.current = id;
      setIdSesion(id);
      try {
        if (id) sessionStorage.setItem(CLAVE_SESION, String(id));
        else sessionStorage.removeItem(CLAVE_SESION);
      } catch {
        /* sin almacenamiento */
      }
    };
    const cambiar = (parcial: Partial<BaseDatos>) => guardar({ ...actual.current, ...parcial });
    const autor = () => actual.current.usuarios.find((u) => u.idUsuario === sesion.current);
    const esAdmin = () => autor()?.rol === "admin";

    const pasarEstado = (idReserva: number, estado: EstadoReserva, observacion: string) => {
      const { reservas, historial } = actual.current;
      cambiar({
        reservas: reservas.map((r) => (r.idReserva === idReserva ? { ...r, estado } : r)),
        historial: [...historial, {
          idHistorial: siguienteId(historial.map((h) => h.idHistorial)),
          idReserva, estado, idUsuario: sesion.current ?? 0, fechaHora: ahoraISO(), observacion,
        }],
      });
    };

    const acreditarPago = (idPago: number, observacion: string): string => {
      const { pagos, comprobantes, complejo } = actual.current;
      const anio = hoyISO().slice(0, 4);
      const ultimo = Math.max(0, ...comprobantes.filter((c) => c.numero.startsWith(`FAC-${anio}-`)).map((c) => Number(c.numero.slice(9))));
      const numero = `FAC-${anio}-${String(ultimo + 1).padStart(4, "0")}`;
      cambiar({
        pagos: pagos.map((p) => (p.idPago === idPago ? { ...p, estado: "Confirmado", fecha: hoyISO() } : p)),
        comprobantes: [...comprobantes, {
          idComprobante: siguienteId(comprobantes.map((c) => c.idComprobante)),
          idPago, numero, fechaEmision: hoyISO(), ivaPct: complejo.ivaPct,
        }],
      });
      pasarEstado(pagos.find((p) => p.idPago === idPago)!.idReserva, "Confirmada", observacion);
      return numero;
    };

    const validarPersona = (d: DatosCliente, idUsuario?: number): string | null => {
      if (d.nombre.trim().length < 3) return "Ingresá nombre y apellido.";
      if (d.telefono.replace(/\D/g, "").length < 6) return "Ingresá un teléfono válido.";
      if (d.email.trim() && !emailValido(d.email.trim())) return "El email no es válido.";
      if (d.email.trim() && actual.current.usuarios.some((u) => u.idUsuario !== idUsuario && normalizar(u.email) === normalizar(d.email)))
        return "Ya hay una cuenta con ese email.";
      return null;
    };

    const crearCliente = (d: DatosCliente, claveHash: string | null): number => {
      const { usuarios, clientes } = actual.current;
      const idUsuario = siguienteId(usuarios.map((u) => u.idUsuario));
      const idCliente = siguienteId(clientes.map((c) => c.idCliente));
      cambiar({
        usuarios: [...usuarios, { idUsuario, rol: "cliente", nombre: d.nombre.trim(), email: d.email.trim(), claveHash, activo: true }],
        clientes: [...clientes, { idCliente, idUsuario, telefono: d.telefono.trim(), documento: d.documento.trim() }],
      });
      return idCliente;
    };

    return {
      avisar,

      // ---------- Acceso ----------
      ingresar: async (email: string, clave: string): Promise<Resultado> => {
        const hash = await hashClave(clave);
        const u = actual.current.usuarios.find((x) => normalizar(x.email) === normalizar(email));
        if (!u || u.claveHash !== hash) return error("El email o la contraseña no son correctos.");
        if (!u.activo) return error("Tu cuenta está suspendida. Comunicate con el complejo.");
        abrirSesion(u.idUsuario);
        return ok(`Hola, ${u.nombre}`);
      },
      registrar: async (d: DatosCliente, clave: string): Promise<Resultado> => {
        if (!emailValido(d.email.trim())) return error("El email no es válido.");
        if (clave.length < 8) return error("La contraseña tiene que tener al menos 8 caracteres.");
        const hash = await hashClave(clave);
        // Si el administrador ya lo había cargado sin acceso web, se activa esa misma ficha
        const previo = actual.current.usuarios.find((u) => u.claveHash === null && normalizar(u.email) === normalizar(d.email));
        const problema = validarPersona(d, previo?.idUsuario);
        if (problema) return error(problema);
        if (previo) {
          if (!previo.activo) return error("Tu cuenta está suspendida. Comunicate con el complejo.");
          cambiar({ usuarios: actual.current.usuarios.map((u) => (u === previo ? { ...u, claveHash: hash } : u)) });
          abrirSesion(previo.idUsuario);
        } else {
          const idCliente = crearCliente(d, hash);
          abrirSesion(actual.current.clientes.find((c) => c.idCliente === idCliente)!.idUsuario);
        }
        return avisar(ok("Cuenta creada. Ya podés reservar."));
      },
      salir: () => abrirSesion(null),
      cambiarClave: async (vieja: string, nueva: string): Promise<Resultado> => {
        const u = autor();
        if (!u || u.claveHash !== (await hashClave(vieja))) return avisar(error("La contraseña actual no es correcta."));
        if (nueva.length < 8) return avisar(error("La contraseña nueva tiene que tener al menos 8 caracteres."));
        const claveHash = await hashClave(nueva);
        cambiar({ usuarios: actual.current.usuarios.map((x) => (x.idUsuario === u.idUsuario ? { ...x, claveHash } : x)) });
        return avisar(ok("Contraseña actualizada."));
      },

      // ---------- Reservas ----------
      crearReserva: (d: DatosReserva): Resultado => {
        const problema = problemaDelTurno(actual.current, d.idCancha, d.fecha, d.horaInicio, d.horaFin);
        if (problema) return avisar(error(problema));
        const promo = d.codigoPromocion ? promocionVigente(actual.current, d.codigoPromocion) : undefined;
        if (d.codigoPromocion && !promo) return avisar(error("El código de descuento no es válido o venció."));
        let idCliente: number;
        if ("nuevo" in d.cliente) {
          const p = validarPersona(d.cliente.nuevo);
          if (p) return avisar(error(p));
          idCliente = crearCliente(d.cliente.nuevo, null);
        } else idCliente = d.cliente.id;

        const { reservas, pagos, canchas, servicios, complejo } = actual.current;
        const idReserva = siguienteId(reservas.map((r) => r.idReserva));
        const reserva: Reserva = {
          idReserva, idCliente, idCancha: d.idCancha, fecha: d.fecha, horaInicio: d.horaInicio, horaFin: d.horaFin,
          precioHora: canchas.find((c) => c.idCancha === d.idCancha)!.precioHora,
          idPromocion: promo?.idPromocion ?? null, descuentoPct: promo?.porcentaje ?? 0, estado: "Pendiente",
          servicios: d.servicios.filter((s) => s.cantidad > 0).map((s) => ({
            ...s, precioUnitario: servicios.find((x) => x.idServicio === s.idServicio)!.precio,
          })),
          creadaEn: ahoraISO(),
        };
        const idPago = siguienteId(pagos.map((p) => p.idPago));
        cambiar({
          reservas: [...reservas, reserva],
          pagos: [...pagos, { idPago, idReserva, metodo: d.metodo, monto: liquidar(reserva, complejo.ivaPct).total, fecha: hoyISO(), estado: "Pendiente" }],
        });
        pasarEstado(idReserva, "Pendiente", "Reserva creada");
        // La tarjeta se acredita en el momento (simulado); lo demás espera al administrador
        if (d.metodo === "Tarjeta" || (d.pagoRecibido && esAdmin())) {
          const numero = acreditarPago(idPago, `Pago con ${d.metodo.toLowerCase()} acreditado`);
          return avisar(ok(`Reserva ${codigoReserva(idReserva)} confirmada. Comprobante ${numero}.`, idReserva));
        }
        return avisar(ok(`Reserva ${codigoReserva(idReserva)} registrada, pendiente de pago.`, idReserva));
      },
      confirmarPago: (idReserva: number): Resultado => {
        const pago = actual.current.pagos.find((p) => p.idReserva === idReserva);
        if (!pago || pago.estado !== "Pendiente") return avisar(error("Ese pago ya fue procesado."));
        return avisar(ok(`Pago acreditado. Comprobante ${acreditarPago(pago.idPago, `Pago con ${pago.metodo.toLowerCase()} acreditado`)} emitido.`));
      },
      rechazarPago: (idReserva: number): Resultado => {
        const { pagos } = actual.current;
        if (pagos.find((p) => p.idReserva === idReserva)?.estado !== "Pendiente") return avisar(error("Ese pago ya fue procesado."));
        cambiar({ pagos: pagos.map((p) => (p.idReserva === idReserva ? { ...p, estado: "Rechazado" } : p)) });
        pasarEstado(idReserva, "Cancelada", "Pago rechazado");
        return avisar(ok("Pago rechazado. El horario quedó libre."));
      },
      registrarIngreso: (idReserva: number): Resultado => {
        const r = actual.current.reservas.find((x) => x.idReserva === idReserva);
        if (!r) return avisar(error("No existe esa reserva."));
        if (r.estado === "Finalizada") return avisar(error("El ingreso ya estaba registrado."));
        if (r.estado !== "Confirmada") return avisar(error(`La reserva está ${r.estado.toLowerCase()}: no se puede registrar el ingreso.`));
        if (r.fecha > hoyISO()) return avisar(error("La reserva es para otro día."));
        pasarEstado(idReserva, "Finalizada", "Ingreso registrado");
        return avisar(ok(`Ingreso registrado para ${codigoReserva(idReserva)}.`));
      },
      cancelarReserva: (idReserva: number, motivo: string, porcentajeAdmin?: number): Resultado => {
        const { reservas, pagos, reembolsos } = actual.current;
        const r = reservas.find((x) => x.idReserva === idReserva);
        const pago = pagos.find((p) => p.idReserva === idReserva);
        if (!r || !pago || r.estado === "Cancelada" || r.estado === "Finalizada") return avisar(error("Esta reserva ya no se puede cancelar."));
        if (!esAdmin() && yaEmpezo(r)) return avisar(error("El turno ya empezó: no se puede cancelar."));
        let devuelto = 0;
        if (pago.estado === "Confirmado") {
          const pct = esAdmin() && porcentajeAdmin !== undefined ? porcentajeAdmin : porcentajeReembolso(actual.current, r);
          devuelto = Math.round((pago.monto * pct) / 100);
          if (devuelto > 0)
            cambiar({ reembolsos: [...reembolsos, { idReembolso: siguienteId(reembolsos.map((x) => x.idReembolso)), idPago: pago.idPago, monto: devuelto, fecha: hoyISO(), motivo }] });
        } else cambiar({ pagos: pagos.map((p) => (p.idPago === pago.idPago ? { ...p, estado: "Anulado" } : p)) });
        pasarEstado(idReserva, "Cancelada", motivo);
        return avisar(ok(devuelto > 0 ? "Reserva cancelada y reembolso registrado." : "Reserva cancelada."));
      },
      reprogramar: (idReserva: number, fecha: string, horaInicio: string, horaFin: string): Resultado => {
        const r = actual.current.reservas.find((x) => x.idReserva === idReserva);
        if (!r || (r.estado !== "Pendiente" && r.estado !== "Confirmada")) return avisar(error("Esta reserva ya no se puede reprogramar."));
        if (!esAdmin() && yaEmpezo(r)) return avisar(error("El turno ya empezó: no se puede reprogramar."));
        const problema = problemaDelTurno(actual.current, r.idCancha, fecha, horaInicio, horaFin, idReserva);
        if (problema) return avisar(error(problema));
        const antes = `${r.fecha} ${r.horaInicio}`;
        cambiar({ reservas: actual.current.reservas.map((x) => (x === r ? { ...x, fecha, horaInicio, horaFin } : x)) });
        pasarEstado(idReserva, r.estado, `Reprogramada (antes ${antes})`);
        return avisar(ok("Reserva reprogramada."));
      },

      // ---------- Administración de tablas ----------
      guardarCancha: (d: Omit<Cancha, "idCancha">, id?: number): Resultado => {
        const { canchas } = actual.current;
        if (!d.nombre.trim()) return avisar(error("Ingresá el nombre de la cancha."));
        if (!(d.precioHora > 0)) return avisar(error("El precio por hora tiene que ser mayor a cero."));
        if (!Number.isInteger(d.capacidad) || d.capacidad < 1) return avisar(error("La capacidad tiene que ser un número entero mayor a cero."));
        if (canchas.some((c) => c.idCancha !== id && normalizar(c.nombre) === normalizar(d.nombre))) return avisar(error("Ya hay una cancha con ese nombre."));
        const datos = { ...d, nombre: d.nombre.trim() };
        cambiar({ canchas: id ? canchas.map((c) => (c.idCancha === id ? { idCancha: id, ...datos } : c)) : [...canchas, { idCancha: siguienteId(canchas.map((c) => c.idCancha)), ...datos }] });
        return avisar(ok(id ? "Cancha actualizada." : "Cancha agregada."));
      },
      eliminarCancha: (id: number): Resultado => {
        if (actual.current.reservas.some((r) => r.idCancha === id)) return avisar(error("Tiene reservas registradas. Pasala a Inactiva para que no se pueda reservar."));
        cambiar({ canchas: actual.current.canchas.filter((c) => c.idCancha !== id) });
        return avisar(ok("Cancha eliminada."));
      },
      guardarDeporte: (d: Omit<Deporte, "idDeporte">, id?: number): Resultado => {
        const { deportes } = actual.current;
        if (!d.nombre.trim()) return avisar(error("Ingresá el nombre del deporte."));
        if (d.imagen && !/^https:\/\//.test(d.imagen)) return avisar(error("La imagen tiene que ser una dirección que empiece con https://"));
        if (deportes.some((x) => x.idDeporte !== id && normalizar(x.nombre) === normalizar(d.nombre))) return avisar(error("Ya hay un deporte con ese nombre."));
        const datos = { ...d, nombre: d.nombre.trim() };
        cambiar({ deportes: id ? deportes.map((x) => (x.idDeporte === id ? { idDeporte: id, ...datos } : x)) : [...deportes, { idDeporte: siguienteId(deportes.map((x) => x.idDeporte)), ...datos }] });
        return avisar(ok(id ? "Deporte actualizado." : "Deporte agregado."));
      },
      eliminarDeporte: (id: number): Resultado => {
        const { canchas, deportes, servicios } = actual.current;
        if (canchas.some((c) => c.idDeporte === id)) return avisar(error("No se puede eliminar: tiene canchas asociadas."));
        cambiar({
          deportes: deportes.filter((d) => d.idDeporte !== id),
          servicios: servicios.map((s) => ({ ...s, idDeportes: s.idDeportes.filter((x) => x !== id) })),
        });
        return avisar(ok("Deporte eliminado."));
      },
      guardarServicio: (d: Omit<Servicio, "idServicio">, id?: number): Resultado => {
        const { servicios } = actual.current;
        if (!d.nombre.trim()) return avisar(error("Ingresá el nombre del servicio."));
        if (!(d.precio > 0)) return avisar(error("El precio tiene que ser mayor a cero."));
        if (!d.idDeportes.length) return avisar(error("Elegí al menos un deporte."));
        if (servicios.some((x) => x.idServicio !== id && normalizar(x.nombre) === normalizar(d.nombre))) return avisar(error("Ya hay un servicio con ese nombre."));
        const datos = { ...d, nombre: d.nombre.trim() };
        cambiar({ servicios: id ? servicios.map((x) => (x.idServicio === id ? { idServicio: id, ...datos } : x)) : [...servicios, { idServicio: siguienteId(servicios.map((x) => x.idServicio)), ...datos }] });
        return avisar(ok(id ? "Servicio actualizado." : "Servicio agregado."));
      },
      eliminarServicio: (id: number): Resultado => {
        if (actual.current.reservas.some((r) => r.servicios.some((s) => s.idServicio === id))) return avisar(error("Ya se usó en reservas. Desactivalo en lugar de eliminarlo."));
        cambiar({ servicios: actual.current.servicios.filter((s) => s.idServicio !== id) });
        return avisar(ok("Servicio eliminado."));
      },
      guardarPromocion: (d: Omit<Promocion, "idPromocion">, id?: number): Resultado => {
        const { promociones } = actual.current;
        const codigo = d.codigo.trim().toUpperCase();
        if (!/^[A-Z0-9]{4,20}$/.test(codigo)) return avisar(error("El código lleva de 4 a 20 letras o números, sin espacios."));
        if (!(d.porcentaje >= 1 && d.porcentaje <= 100)) return avisar(error("El descuento tiene que estar entre 1 y 100 %."));
        if (!d.desde || !d.hasta || d.hasta < d.desde) return avisar(error("Revisá las fechas: el fin no puede ser anterior al inicio."));
        if (promociones.some((p) => p.idPromocion !== id && p.codigo === codigo)) return avisar(error("Ya existe ese código."));
        const datos = { ...d, codigo };
        cambiar({ promociones: id ? promociones.map((p) => (p.idPromocion === id ? { idPromocion: id, ...datos } : p)) : [...promociones, { idPromocion: siguienteId(promociones.map((p) => p.idPromocion)), ...datos }] });
        return avisar(ok(id ? "Promoción actualizada." : "Promoción agregada."));
      },
      eliminarPromocion: (id: number): Resultado => {
        if (actual.current.reservas.some((r) => r.idPromocion === id)) return avisar(error("Ya se usó en reservas. Desactivala en lugar de eliminarla."));
        cambiar({ promociones: actual.current.promociones.filter((p) => p.idPromocion !== id) });
        return avisar(ok("Promoción eliminada."));
      },
      guardarCliente: (d: DatosCliente, id?: number): Resultado => {
        const cli = actual.current.clientes.find((c) => c.idCliente === id);
        const problema = validarPersona(d, cli?.idUsuario);
        if (problema) return avisar(error(problema));
        if (!cli) {
          crearCliente(d, null);
          return avisar(ok("Cliente agregado."));
        }
        const { usuarios, clientes } = actual.current;
        if (!d.email.trim() && usuarios.find((u) => u.idUsuario === cli.idUsuario)?.claveHash) return avisar(error("El email es obligatorio: se usa para iniciar sesión."));
        cambiar({
          usuarios: usuarios.map((u) => (u.idUsuario === cli.idUsuario ? { ...u, nombre: d.nombre.trim(), email: d.email.trim() } : u)),
          clientes: clientes.map((c) => (c === cli ? { ...c, telefono: d.telefono.trim(), documento: d.documento.trim() } : c)),
        });
        return avisar(ok("Datos actualizados."));
      },
      alternarCliente: (id: number): Resultado => {
        const c = clientesVista(actual.current).find((x) => x.idCliente === id);
        if (!c) return avisar(error("No existe ese cliente."));
        cambiar({ usuarios: actual.current.usuarios.map((u) => (u.idUsuario === c.idUsuario ? { ...u, activo: !u.activo } : u)) });
        return avisar(ok(c.activo ? "Cuenta suspendida." : "Cuenta reactivada."));
      },
      eliminarCliente: (id: number): Resultado => {
        const { reservas, clientes, usuarios } = actual.current;
        if (reservas.some((r) => r.idCliente === id)) return avisar(error("Tiene reservas registradas. Podés suspender la cuenta."));
        const c = clientes.find((x) => x.idCliente === id);
        cambiar({ clientes: clientes.filter((x) => x !== c), usuarios: usuarios.filter((u) => u.idUsuario !== c?.idUsuario) });
        return avisar(ok("Cliente eliminado."));
      },
      guardarComplejo: (complejo: Complejo, horarios: HorarioAtencion[]): Resultado => {
        if (!/^\d{1,8}-\d$/.test(complejo.ruc.trim())) return avisar(error("El RUC lleva números, guion y dígito verificador. Ej.: 80000000-0"));
        if (!complejo.nombre.trim() || !complejo.razonSocial.trim()) return avisar(error("Completá el nombre y la razón social."));
        const pct = [complejo.ivaPct, complejo.reembolsoTardioPct];
        if (pct.some((p) => !(p >= 0 && p <= 100)) || !(complejo.horasCancelacion >= 0)) return avisar(error("Los porcentajes van de 0 a 100 y las horas no pueden ser negativas."));
        if (horarios.some((h) => h.abierto && !(h.apertura && h.apertura < h.cierre))) return avisar(error("El cierre tiene que ser posterior a la apertura."));
        const hoy = hoyISO();
        const nueva = { ...actual.current, complejo, horarios };
        const afuera = nueva.reservas.filter((r) => {
          if (r.fecha < hoy || (r.estado !== "Pendiente" && r.estado !== "Confirmada")) return false;
          const h = horarioDe(nueva, r.fecha);
          return !h?.abierto || r.horaInicio < h.apertura || r.horaFin > h.cierre;
        }).length;
        guardar(nueva);
        return avisar(ok(afuera ? `Configuración guardada. Ojo: ${afuera} reserva(s) quedaron fuera del nuevo horario.` : "Configuración guardada."));
      },
      restablecer: (): Resultado => {
        guardar(crearDatosIniciales());
        abrirSesion(1);
        return avisar(ok("Se restablecieron los datos de ejemplo."));
      },
    };
  }, [guardar]);

  const usuario: Usuario | undefined = bd.usuarios.find((u) => u.idUsuario === idSesion && u.activo);
  return { bd, usuario, avisos, acciones };
}

type Store = ReturnType<typeof useCrearStore>;
const Contexto = createContext<Store | null>(null);

export function ProveedorStore({ children }: { children: ReactNode }) {
  return <Contexto.Provider value={useCrearStore()}>{children}</Contexto.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useStore = (): Store => {
  const s = useContext(Contexto);
  if (!s) throw new Error("useStore necesita ProveedorStore");
  return s;
};

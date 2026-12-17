import type { BaseDatos, EstadoPago, EstadoReserva, MetodoPago, Reserva } from "@/types";
import { liquidar } from "@/logica";
import { calcularHoras, hoyISO, sumarDias } from "@/utils";

// SHA-256 de "admin123" y "cliente123" (cuentas de demostración)
const CLAVE_ADMIN = "240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9";
const CLAVE_CLIENTE = "09a31a7001e261ab1e056182a71d3cf57f582ca9a29cff5eb83be0f0549730a9";

export const CUENTAS_DEMO = {
  admin: { email: "admin@canchas.com", clave: "admin123" },
  cliente: { email: "martin.gomez@email.com", clave: "cliente123" },
};

const foto = (ruta: string) => `https://images.pexels.com/photos/${ruta}?auto=compress&cs=tinysrgb&w=900`;

/** Datos de ejemplo. Las fechas se calculan desde hoy para que nunca queden viejas. */
export const crearDatosIniciales = (): BaseDatos => {
  const hoy = hoyISO();
  const dia = (n: number) => sumarDias(hoy, n);

  const bd: BaseDatos = {
    complejo: {
      nombre: "CanchaPro",
      razonSocial: "CanchaPro Complejo Deportivo S.A.",
      ruc: "80000000-0",
      direccion: "Avda. del Deporte 1250, Asunción",
      telefono: "+595 21 555 000",
      ivaPct: 10,
      horasCancelacion: 24,
      reembolsoTardioPct: 50,
    },
    horarios: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ dia: d, abierto: true, apertura: "08:00", cierre: "23:00" })),
    usuarios: [
      { idUsuario: 1, rol: "admin", nombre: "Administrador", email: "admin@canchas.com", claveHash: CLAVE_ADMIN, activo: true },
      { idUsuario: 2, rol: "cliente", nombre: "Martín Gómez", email: "martin.gomez@email.com", claveHash: CLAVE_CLIENTE, activo: true },
      { idUsuario: 3, rol: "cliente", nombre: "Lucía Fernández", email: "lucia.fernandez@email.com", claveHash: CLAVE_CLIENTE, activo: true },
      { idUsuario: 4, rol: "cliente", nombre: "Carlos Pérez", email: "carlos.perez@email.com", claveHash: CLAVE_CLIENTE, activo: true },
      { idUsuario: 5, rol: "cliente", nombre: "Sofía Romero", email: "sofia.romero@email.com", claveHash: null, activo: true },
    ],
    clientes: [
      { idCliente: 1, idUsuario: 2, telefono: "+595 981 555 001", documento: "4.111.222" },
      { idCliente: 2, idUsuario: 3, telefono: "+595 971 555 002", documento: "4.222.333" },
      { idCliente: 3, idUsuario: 4, telefono: "+595 982 555 003", documento: "3.333.444" },
      { idCliente: 4, idUsuario: 5, telefono: "+595 991 555 004", documento: "" },
    ],
    deportes: [
      { idDeporte: 1, nombre: "Fútbol", descripcion: "Fútbol 5 y fútbol 7", imagen: foto("186239/pexels-photo-186239.jpeg") },
      { idDeporte: 2, nombre: "Pádel", descripcion: "Partidos de dobles", imagen: foto("38155778/pexels-photo-38155778.jpeg") },
      { idDeporte: 3, nombre: "Tenis", descripcion: "Singles y dobles", imagen: foto("13441232/pexels-photo-13441232.jpeg") },
      { idDeporte: 4, nombre: "Básquet", descripcion: "Cancha completa", imagen: foto("34688570/pexels-photo-34688570.jpeg") },
    ],
    superficies: [
      { idSuperficie: 1, nombre: "Césped sintético" },
      { idSuperficie: 2, nombre: "Polvo de ladrillo" },
      { idSuperficie: 3, nombre: "Parqué" },
      { idSuperficie: 4, nombre: "Cemento" },
    ],
    canchas: [
      { idCancha: 1, nombre: "Cancha A - Fútbol 5", idDeporte: 1, idSuperficie: 1, precioHora: 120000, capacidad: 10, techada: true, estado: "Activa" },
      { idCancha: 2, nombre: "Cancha B - Fútbol 7", idDeporte: 1, idSuperficie: 1, precioHora: 180000, capacidad: 14, techada: false, estado: "Activa" },
      { idCancha: 3, nombre: "Cancha Pádel 1", idDeporte: 2, idSuperficie: 1, precioHora: 100000, capacidad: 4, techada: true, estado: "Activa" },
      { idCancha: 4, nombre: "Cancha Pádel 2", idDeporte: 2, idSuperficie: 1, precioHora: 100000, capacidad: 4, techada: false, estado: "Mantenimiento" },
      { idCancha: 5, nombre: "Cancha Tenis Central", idDeporte: 3, idSuperficie: 2, precioHora: 80000, capacidad: 4, techada: false, estado: "Activa" },
      { idCancha: 6, nombre: "Gimnasio Básquet", idDeporte: 4, idSuperficie: 3, precioHora: 150000, capacidad: 10, techada: true, estado: "Activa" },
    ],
    servicios: [
      { idServicio: 1, nombre: "Pelota", precio: 10000, activo: true, idDeportes: [1, 4] },
      { idServicio: 2, nombre: "Juego de chalecos", precio: 15000, activo: true, idDeportes: [1, 4] },
      { idServicio: 3, nombre: "Alquiler de paleta", precio: 20000, activo: true, idDeportes: [2] },
      { idServicio: 4, nombre: "Alquiler de raqueta", precio: 25000, activo: true, idDeportes: [3] },
      { idServicio: 5, nombre: "Tubo de pelotas", precio: 35000, activo: true, idDeportes: [2, 3] },
      { idServicio: 6, nombre: "Árbitro", precio: 80000, activo: true, idDeportes: [1, 4] },
    ],
    promociones: [
      { idPromocion: 1, codigo: "BIENVENIDA10", descripcion: "10 % en tu reserva", porcentaje: 10, desde: dia(-30), hasta: dia(90), activa: true },
      { idPromocion: 2, codigo: "VERANO20", descripcion: "20 % por temporada de verano", porcentaje: 20, desde: dia(-60), hasta: dia(-5), activa: true },
    ],
    reservas: [],
    historial: [],
    pagos: [],
    comprobantes: [],
    reembolsos: [],
  };

  type Fila = [cliente: number, cancha: number, fecha: number, inicio: string, fin: string, metodo: MetodoPago, estado: EstadoReserva, servicios?: [number, number][], promo?: boolean];
  const filas: Fila[] = [
    [1, 1, -18, "18:00", "19:00", "Tarjeta", "Finalizada", [[1, 1]]],
    [2, 3, -15, "20:00", "21:30", "Transferencia", "Finalizada", [[3, 4], [5, 1]]],
    [3, 5, -12, "09:00", "10:00", "Efectivo", "Finalizada"],
    [4, 2, -9, "16:00", "18:00", "Tarjeta", "Finalizada", [[6, 1], [2, 1]]],
    [1, 3, -6, "19:00", "20:00", "Tarjeta", "Cancelada"],
    [2, 6, -4, "17:00", "19:00", "Efectivo", "Finalizada", [[1, 1]]],
    [3, 1, -2, "21:00", "22:00", "Transferencia", "Finalizada", [], true],
    [4, 5, -1, "10:00", "12:00", "Tarjeta", "Finalizada", [[4, 2]]],
    [1, 1, 0, "22:00", "23:00", "Tarjeta", "Confirmada", [[1, 1], [2, 1]]],
    [3, 3, 0, "21:00", "22:00", "Efectivo", "Pendiente"],
    [2, 5, 1, "09:00", "10:00", "Transferencia", "Pendiente", [[5, 1]]],
    [1, 2, 2, "20:00", "22:00", "Transferencia", "Pendiente", [[6, 1]], true],
    [4, 6, 3, "18:00", "19:30", "Tarjeta", "Confirmada"],
    [2, 1, 4, "19:00", "20:00", "Tarjeta", "Confirmada", [[1, 1]]],
  ];

  filas.forEach(([idCliente, idCancha, d, horaInicio, horaFin, metodo, estado, servicios = [], promo], i) => {
    const idReserva = i + 1;
    const alta = dia(Math.min(d - 2, -1));
    const reserva: Reserva = {
      idReserva, idCliente, idCancha, fecha: dia(d), horaInicio, horaFin,
      precioHora: bd.canchas.find((c) => c.idCancha === idCancha)!.precioHora,
      idPromocion: promo ? 1 : null,
      descuentoPct: promo ? 10 : 0,
      estado,
      servicios: servicios.map(([idServicio, cantidad]) => ({
        idServicio, cantidad, precioUnitario: bd.servicios.find((s) => s.idServicio === idServicio)!.precio,
      })),
      creadaEn: `${alta}T10:00`,
    };
    bd.reservas.push(reserva);

    const idUsuario = bd.clientes.find((c) => c.idCliente === idCliente)!.idUsuario;
    const pasar = (e: EstadoReserva, fechaHora: string, quien: number, observacion: string) =>
      bd.historial.push({ idHistorial: bd.historial.length + 1, idReserva, estado: e, idUsuario: quien, fechaHora, observacion });
    pasar("Pendiente", `${alta}T10:00`, idUsuario, "Reserva creada");

    const estadoPago: EstadoPago = estado === "Pendiente" ? "Pendiente" : "Confirmado";
    const monto = liquidar(reserva, bd.complejo.ivaPct).total;
    bd.pagos.push({ idPago: idReserva, idReserva, metodo, monto, fecha: alta, estado: estadoPago });
    if (estado === "Pendiente") return;

    bd.comprobantes.push({
      idComprobante: bd.comprobantes.length + 1, idPago: idReserva,
      numero: `FAC-${alta.slice(0, 4)}-${String(bd.comprobantes.length + 1).padStart(4, "0")}`,
      fechaEmision: alta, ivaPct: bd.complejo.ivaPct,
    });
    pasar("Confirmada", `${alta}T10:05`, metodo === "Tarjeta" ? idUsuario : 1, `Pago con ${metodo.toLowerCase()} acreditado`);
    if (estado === "Finalizada") pasar("Finalizada", `${dia(d)}T${horaInicio}`, 1, "Ingreso registrado");
    if (estado === "Cancelada") {
      pasar("Cancelada", `${dia(d - 1)}T08:00`, idUsuario, "Cancelada por el cliente");
      bd.reembolsos.push({ idReembolso: 1, idPago: idReserva, monto, fecha: dia(d - 1), motivo: "Cancelada por el cliente" });
    }
  });

  return bd;
};

export const duracionesDisponibles = [1, 1.5, 2, 3];
export const metodosPago: MetodoPago[] = ["Tarjeta", "Transferencia", "Efectivo"];
export const horasTexto = (inicio: string, fin: string) => `${String(calcularHoras(inicio, fin)).replace(".", ",")} h`;

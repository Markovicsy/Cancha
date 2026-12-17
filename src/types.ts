// Cada interfaz equivale a una tabla del diagrama EER (ver canchapro_bd.sql).

export type Rol = "admin" | "cliente";
export type EstadoCancha = "Activa" | "Mantenimiento" | "Inactiva";
export type EstadoReserva = "Pendiente" | "Confirmada" | "Finalizada" | "Cancelada";
export type EstadoPago = "Pendiente" | "Confirmado" | "Rechazado" | "Anulado";
export type MetodoPago = "Tarjeta" | "Efectivo" | "Transferencia";

/** usuarios */
export interface Usuario {
  idUsuario: number;
  rol: Rol;
  nombre: string;
  email: string;
  /** null = cliente cargado por el administrador que todavía no creó su acceso web */
  claveHash: string | null;
  activo: boolean;
}

/** clientes (1:1 con usuarios) */
export interface Cliente {
  idCliente: number;
  idUsuario: number;
  telefono: string;
  documento: string;
}

/** Unión clientes + usuarios, como la usan las pantallas */
export interface ClienteVista extends Cliente {
  nombre: string;
  email: string;
  activo: boolean;
  tieneAcceso: boolean;
}

/** deportes */
export interface Deporte {
  idDeporte: number;
  nombre: string;
  descripcion: string;
  imagen: string;
}

/** tipos_superficie */
export interface Superficie {
  idSuperficie: number;
  nombre: string;
}

/** canchas */
export interface Cancha {
  idCancha: number;
  nombre: string;
  idDeporte: number;
  idSuperficie: number;
  precioHora: number;
  capacidad: number;
  techada: boolean;
  estado: EstadoCancha;
}

/** servicios; idDeportes sale de la tabla intermedia servicio_deporte */
export interface Servicio {
  idServicio: number;
  nombre: string;
  precio: number;
  activo: boolean;
  idDeportes: number[];
}

/** promociones */
export interface Promocion {
  idPromocion: number;
  codigo: string;
  descripcion: string;
  porcentaje: number;
  desde: string;
  hasta: string;
  activa: boolean;
}

/** reserva_servicio (tabla intermedia) */
export interface ReservaServicio {
  idServicio: number;
  cantidad: number;
  precioUnitario: number;
}

/** reservas */
export interface Reserva {
  idReserva: number;
  idCliente: number;
  idCancha: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  /** precio por hora vigente al momento de reservar */
  precioHora: number;
  idPromocion: number | null;
  descuentoPct: number;
  estado: EstadoReserva;
  servicios: ReservaServicio[];
  creadaEn: string;
}

/** historial_estados_reserva */
export interface HistorialReserva {
  idHistorial: number;
  idReserva: number;
  estado: EstadoReserva;
  idUsuario: number;
  fechaHora: string;
  observacion: string;
}

/** pagos (1:1 con reservas) */
export interface Pago {
  idPago: number;
  idReserva: number;
  metodo: MetodoPago;
  monto: number;
  fecha: string;
  estado: EstadoPago;
}

/** comprobantes (1:1 con pagos) */
export interface Comprobante {
  idComprobante: number;
  idPago: number;
  numero: string;
  fechaEmision: string;
  ivaPct: number;
}

/** reembolsos (1:1 con pagos) */
export interface Reembolso {
  idReembolso: number;
  idPago: number;
  monto: number;
  fecha: string;
  motivo: string;
}

/** complejos */
export interface Complejo {
  nombre: string;
  razonSocial: string;
  ruc: string;
  direccion: string;
  telefono: string;
  ivaPct: number;
  horasCancelacion: number;
  reembolsoTardioPct: number;
}

/** horarios_atencion (0 = domingo) */
export interface HorarioAtencion {
  dia: number;
  abierto: boolean;
  apertura: string;
  cierre: string;
}

export interface BaseDatos {
  complejo: Complejo;
  horarios: HorarioAtencion[];
  usuarios: Usuario[];
  clientes: Cliente[];
  deportes: Deporte[];
  superficies: Superficie[];
  canchas: Cancha[];
  servicios: Servicio[];
  promociones: Promocion[];
  reservas: Reserva[];
  historial: HistorialReserva[];
  pagos: Pago[];
  comprobantes: Comprobante[];
  reembolsos: Reembolso[];
}

export interface DatosReserva {
  cliente: { id: number } | { nuevo: DatosCliente };
  idCancha: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  servicios: { idServicio: number; cantidad: number }[];
  codigoPromocion: string;
  metodo: MetodoPago;
  pagoRecibido: boolean;
}

export interface DatosCliente {
  nombre: string;
  email: string;
  telefono: string;
  documento: string;
}

export type Resultado = { ok: true; mensaje: string; id?: number } | { ok: false; mensaje: string };

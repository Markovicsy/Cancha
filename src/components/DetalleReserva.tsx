import { useState } from "react";
import { Ban, CalendarClock, Check, FileText, LogIn, X } from "lucide-react";
import { detalleReserva, porcentajeReembolso, yaEmpezo } from "@/logica";
import { useStore } from "@/store";
import { calcularHoras, aHora, aMinutos, codigoReserva, formatFecha, formatFechaHora, formatMoneda, hoyISO } from "@/utils";
import { Campo, Confirmar, Estado, Modal } from "@/components/ui";
import Desglose from "@/components/Desglose";
import ModalComprobante from "@/components/ModalComprobante";
import SelectorHorario from "@/components/SelectorHorario";

/** Ficha de la reserva con las acciones que corresponden al rol y al estado */
export default function DetalleReserva({ idReserva, onClose }: { idReserva: number; onClose: () => void }) {
  const { bd, usuario, acciones } = useStore();
  const [abierto, setAbierto] = useState<"" | "comprobante" | "cancelar" | "reprogramar" | "rechazar">("");
  const r = bd.reservas.find((x) => x.idReserva === idReserva);
  if (!r) return null;
  const { cancha, cliente, pago, comprobante, reembolso, promocion, historial } = detalleReserva(bd, r);
  const admin = usuario?.rol === "admin";
  const vigente = r.estado === "Pendiente" || r.estado === "Confirmada";
  const modificable = vigente && (admin || !yaEmpezo(r));
  const cerrar = () => setAbierto("");

  return (
    <>
      <Modal titulo={`Reserva ${codigoReserva(r.idReserva)}`} subtitulo={cancha?.nombre} onClose={onClose} ancho="max-w-xl" pie={<>
        {modificable && <button className="btn-secundario text-rose-700" onClick={() => setAbierto("cancelar")}><Ban className="h-4 w-4" /> Cancelar reserva</button>}
        {modificable && <button className="btn-secundario" onClick={() => setAbierto("reprogramar")}><CalendarClock className="h-4 w-4" /> Reprogramar</button>}
        {admin && pago?.estado === "Pendiente" && <button className="btn-secundario text-rose-700" onClick={() => setAbierto("rechazar")}><X className="h-4 w-4" /> Rechazar pago</button>}
        {admin && pago?.estado === "Pendiente" && <button className="btn-primario" onClick={() => acciones.confirmarPago(r.idReserva)}><Check className="h-4 w-4" /> Confirmar pago</button>}
        {admin && r.estado === "Confirmada" && r.fecha <= hoyISO() && <button className="btn-primario" onClick={() => acciones.registrarIngreso(r.idReserva)}><LogIn className="h-4 w-4" /> Registrar ingreso</button>}
        <button className="btn-secundario" onClick={() => setAbierto("comprobante")}><FileText className="h-4 w-4" /> {comprobante ? "Comprobante" : "Constancia"}</button>
      </>}>
        <div className="space-y-5 text-sm">
          <div className="flex flex-wrap gap-x-5 gap-y-2"><span>Reserva <Estado valor={r.estado} /></span>{pago && <span>Pago ({pago.metodo.toLowerCase()}) <Estado valor={pago.estado} /></span>}</div>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div><dt className="text-gray-500">Fecha</dt><dd className="font-medium">{formatFecha(r.fecha)}, {r.horaInicio} a {r.horaFin}</dd></div>
            {admin && <div><dt className="text-gray-500">Cliente</dt><dd className="font-medium">{cliente?.nombre} · {cliente?.telefono}</dd></div>}
            {promocion && <div><dt className="text-gray-500">Promoción</dt><dd className="font-medium">{promocion.codigo}</dd></div>}
            {reembolso && <div><dt className="text-gray-500">Reembolso</dt><dd className="font-medium">{formatMoneda(reembolso.monto)} el {formatFecha(reembolso.fecha)}</dd></div>}
          </dl>
          <div className="rounded-xl bg-gray-50 p-4 ring-1 ring-gray-200"><Desglose r={r} ivaPct={comprobante?.ivaPct ?? bd.complejo.ivaPct} /></div>
          <div>
            <h3 className="mb-2 font-semibold">Historial</h3>
            <ol className="space-y-3 border-l-2 border-gray-200 pl-4">
              {historial.map((h) => (
                <li key={h.idHistorial} className="relative before:absolute before:-left-[21px] before:top-1.5 before:h-2 before:w-2 before:rounded-full before:bg-emerald-700">
                  <p className="font-medium">{h.observacion} <span className="font-normal text-gray-500">({h.estado})</span></p>
                  <p className="text-xs text-gray-500">{formatFechaHora(h.fechaHora)} · {bd.usuarios.find((u) => u.idUsuario === h.idUsuario)?.nombre ?? "Sistema"}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Modal>
      {abierto === "comprobante" && <ModalComprobante idReserva={r.idReserva} onClose={cerrar} />}
      {abierto === "cancelar" && <ModalCancelar idReserva={r.idReserva} onClose={cerrar} />}
      {abierto === "reprogramar" && <ModalReprogramar idReserva={r.idReserva} onClose={cerrar} />}
      {abierto === "rechazar" && <Confirmar titulo="Rechazar el pago" texto="La reserva se cancela y el horario vuelve a quedar libre." accion="Rechazar pago" onClose={cerrar} onConfirmar={() => acciones.rechazarPago(r.idReserva)} />}
    </>
  );
}

function ModalCancelar({ idReserva, onClose }: { idReserva: number; onClose: () => void }) {
  const { bd, usuario, acciones } = useStore();
  const r = bd.reservas.find((x) => x.idReserva === idReserva)!;
  const { pago } = detalleReserva(bd, r);
  const admin = usuario?.rol === "admin";
  const [motivo, setMotivo] = useState("");
  const [pctAdmin, setPctAdmin] = useState(100);
  const pagado = pago?.estado === "Confirmado";
  const pct = admin ? pctAdmin : porcentajeReembolso(bd, r);
  return (
    <Modal titulo="Cancelar la reserva" onClose={onClose} pie={<>
      <button className="btn-secundario" onClick={onClose}>Volver</button>
      <button className="btn-peligro" onClick={() => { if (acciones.cancelarReserva(idReserva, motivo.trim() || (admin ? "Cancelada por el complejo" : "Cancelada por el cliente"), pctAdmin).ok) onClose(); }}>Cancelar reserva</button>
    </>}>
      <div className="space-y-4 text-sm">
        {pagado && admin && <Campo etiqueta="Reembolso"><select className="campo" value={pctAdmin} onChange={(e) => setPctAdmin(Number(e.target.value))}>{[100, 75, 50, 25, 0].map((p) => <option key={p} value={p}>{p} %</option>)}</select></Campo>}
        <div className="rounded-xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-200">
          {pagado ? <>
            <p className="text-base font-semibold">Se devuelven {formatMoneda(Math.round((pago!.monto * pct) / 100))} ({pct} %)</p>
            {!admin && <p className="mt-1">Con {bd.complejo.horasCancelacion} h o más de anticipación se devuelve el 100 %; después, el {bd.complejo.reembolsoTardioPct} %.</p>}
          </> : <p>Todavía no hay un pago acreditado, así que no corresponde reembolso.</p>}
        </div>
        <Campo etiqueta="Motivo (opcional)"><input className="campo" maxLength={150} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></Campo>
      </div>
    </Modal>
  );
}

function ModalReprogramar({ idReserva, onClose }: { idReserva: number; onClose: () => void }) {
  const { bd, acciones } = useStore();
  const r = bd.reservas.find((x) => x.idReserva === idReserva)!;
  const [fecha, setFecha] = useState(r.fecha < hoyISO() ? hoyISO() : r.fecha);
  const [inicio, setInicio] = useState("");
  const duracion = calcularHoras(r.horaInicio, r.horaFin);
  return (
    <Modal titulo="Reprogramar" subtitulo="Misma cancha y duración: el importe no cambia" onClose={onClose} pie={<>
      <button className="btn-secundario" onClick={onClose}>Volver</button>
      <button className="btn-primario" disabled={!inicio} onClick={() => { if (acciones.reprogramar(idReserva, fecha, inicio, aHora(aMinutos(inicio) + duracion * 60)).ok) onClose(); }}>Guardar cambio</button>
    </>}>
      <div className="space-y-4">
        <Campo etiqueta="Nueva fecha"><input type="date" className="campo" min={hoyISO()} value={fecha} onChange={(e) => { setFecha(e.target.value); setInicio(""); }} /></Campo>
        <SelectorHorario idCancha={r.idCancha} fecha={fecha} inicio={inicio} duracion={duracion} duracionFija excluir={idReserva} onInicio={setInicio} />
      </div>
    </Modal>
  );
}

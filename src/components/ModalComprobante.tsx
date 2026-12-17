import qrcode from "qrcode-generator";
import { Printer } from "lucide-react";
import { detalleReserva } from "@/logica";
import { useStore } from "@/store";
import { codigoReserva, formatFecha, formatMoneda } from "@/utils";
import { Estado, Modal, imprimir } from "@/components/ui";
import Desglose from "@/components/Desglose";

function CodigoQR({ texto }: { texto: string }) {
  const qr = qrcode(0, "M");
  // Sin tildes: así lo lee igual cualquier lector
  qr.addData(texto.normalize("NFD").replace(/[^\n\x20-\x7e]/g, ""));
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return <svg viewBox={`0 0 ${n + 8} ${n + 8}`} role="img" aria-label="Código QR de la reserva" className="h-36 w-36 shrink-0 bg-white" shapeRendering="crispEdges"><path d={d} fill="#000" /></svg>;
}

/** Factura si el pago está acreditado; constancia de reserva si todavía no */
export default function ModalComprobante({ idReserva, onClose }: { idReserva: number; onClose: () => void }) {
  const { bd } = useStore();
  const r = bd.reservas.find((x) => x.idReserva === idReserva);
  if (!r) return null;
  const { cancha, cliente, pago, comprobante, reembolso } = detalleReserva(bd, r);
  const c = bd.complejo;
  const codigo = codigoReserva(r.idReserva);
  const ivaPct = comprobante?.ivaPct ?? c.ivaPct;
  const qr = [
    `${c.nombre} - ${codigo}`, comprobante ? `Comprobante ${comprobante.numero}` : "Sin comprobante (pago no acreditado)",
    cancha?.nombre ?? "", `${r.fecha} de ${r.horaInicio} a ${r.horaFin}`, `Total ${formatMoneda(pago?.monto ?? 0).replace("\u00a0", " ")}`,
  ].join("\n");
  const dato = (t: string, v: string) => <div><dt className="text-xs text-gray-500">{t}</dt><dd className="font-medium">{v}</dd></div>;

  return (
    <Modal titulo={comprobante ? "Comprobante de pago" : "Constancia de reserva"} onClose={onClose} ancho="max-w-lg" pie={<>
      <button className="btn-secundario" onClick={onClose}>Cerrar</button>
      <button className="btn-primario" onClick={imprimir}><Printer className="h-4 w-4" /> Imprimir o guardar PDF</button>
    </>}>
      <article className="imprimible space-y-5">
        <header className="flex items-start justify-between gap-4 border-b border-gray-300 pb-4">
          <div>
            <p className="text-lg font-bold text-emerald-800">{c.nombre}</p>
            <p className="text-xs leading-5 text-gray-600">{c.razonSocial}<br />RUC {c.ruc}<br />{c.direccion} · {c.telefono}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">{comprobante ? "Comprobante N.º" : "Reserva N.º"}</p>
            <p className="whitespace-nowrap font-bold tabular-nums">{comprobante?.numero ?? codigo}</p>
            <p className="text-xs text-gray-600">{formatFecha(comprobante?.fechaEmision ?? r.creadaEn)}</p>
          </div>
        </header>
        <div className="flex items-center justify-between gap-4">
          <dl className="grid flex-1 gap-2.5 text-sm">
            {dato("Cliente", `${cliente?.nombre ?? "—"}${cliente?.documento ? ` · CI/RUC ${cliente.documento}` : ""}`)}
            {dato("Turno", `${cancha?.nombre ?? "—"}, ${formatFecha(r.fecha)}, ${r.horaInicio} a ${r.horaFin}`)}
            {dato("Método de pago", pago?.metodo ?? "—")}
          </dl>
          <div className="text-center"><CodigoQR texto={qr} /><p className="text-xs font-semibold tabular-nums">{codigo}</p></div>
        </div>
        <Desglose r={r} ivaPct={ivaPct} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span>Reserva <Estado valor={r.estado} /></span>{pago && <span>Pago <Estado valor={pago.estado} /></span>}
          {reembolso && <span>Reembolsado <strong>{formatMoneda(reembolso.monto)}</strong></span>}
        </div>
        <p className="text-xs text-gray-500">{r.estado === "Pendiente" ? "El comprobante se emite cuando se acredita el pago. " : ""}Presentá el código QR o el número de reserva al ingresar. Documento de demostración, sin validez fiscal.</p>
      </article>
    </Modal>
  );
}

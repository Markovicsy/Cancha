import { useState } from "react";
import { FileText } from "lucide-react";
import { detalleReserva } from "@/logica";
import { useStore } from "@/store";
import { formatFecha, formatMoneda } from "@/utils";
import { Encabezado, Estado, Tabla, Vacio } from "@/components/ui";
import ModalComprobante from "@/components/ModalComprobante";

export default function MisPagos() {
  const { bd, usuario } = useStore();
  const [ver, setVer] = useState<number | null>(null);
  const idCliente = bd.clientes.find((c) => c.idUsuario === usuario?.idUsuario)?.idCliente;
  const pagos = bd.reservas.filter((r) => r.idCliente === idCliente).map((r) => detalleReserva(bd, r)).sort((a, b) => b.reserva.idReserva - a.reserva.idReserva);
  const pagado = pagos.filter((p) => p.pago?.estado === "Confirmado").reduce((s, p) => s + p.total - (p.reembolso?.monto ?? 0), 0);
  const pendiente = pagos.filter((p) => p.pago?.estado === "Pendiente").reduce((s, p) => s + p.total, 0);
  return (
    <>
      <Encabezado titulo="Mis pagos" texto="Comprobantes, pagos pendientes y reembolsos" />
      <dl className="tarjeta mb-5 grid grid-cols-2 divide-x divide-gray-200">
        <div className="p-4"><dt className="text-sm text-gray-600">Pagado, menos reembolsos</dt><dd className="text-xl font-bold tabular-nums">{formatMoneda(pagado)}</dd></div>
        <div className="p-4"><dt className="text-sm text-gray-600">Pendiente de acreditar</dt><dd className="text-xl font-bold tabular-nums text-amber-800">{formatMoneda(pendiente)}</dd></div>
      </dl>
      <section className="tarjeta overflow-hidden">
        <Tabla columnas={[{ titulo: "Comprobante" }, { titulo: "Concepto" }, { titulo: "Método" }, { titulo: "Monto", derecha: true }, { titulo: "Reembolso", derecha: true }, { titulo: "Estado" }, { titulo: "", derecha: true }]}
          vacio={<Vacio texto="Todavía no tenés pagos."><a href="#/reservar" className="btn-primario">Reservar una cancha</a></Vacio>}
          filas={pagos.map((p) => ({ id: p.reserva.idReserva, celdas: [
            <span className="whitespace-nowrap font-mono text-xs">{p.comprobante?.numero ?? "Sin emitir"}</span>,
            <><span className="font-medium">{p.cancha?.nombre}</span><span className="block text-xs text-gray-500">{formatFecha(p.reserva.fecha)}</span></>,
            p.pago?.metodo, <strong>{formatMoneda(p.total)}</strong>, p.reembolso ? formatMoneda(p.reembolso.monto) : "—",
            p.pago && <Estado valor={p.pago.estado} />,
            <button className="btn-secundario !px-3 !py-1.5" onClick={() => setVer(p.reserva.idReserva)}><FileText className="h-4 w-4" /> Ver</button>,
          ] }))} />
      </section>
      {ver !== null && <ModalComprobante idReserva={ver} onClose={() => setVer(null)} />}
    </>
  );
}

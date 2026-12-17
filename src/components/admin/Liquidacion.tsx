import { useState } from "react";
import { Check, Download, Eye, Printer } from "lucide-react";
import { metodosPago } from "@/data";
import { detalleReserva } from "@/logica";
import { useStore } from "@/store";
import { codigoReserva, descargarCSV, formatFecha, formatMoneda, hoyISO, sumarDias } from "@/utils";
import { BotonIcono, Campo, Encabezado, Estado, Tabla, Vacio, imprimir } from "@/components/ui";
import DetalleReserva from "@/components/DetalleReserva";

export default function Liquidacion() {
  const { bd, acciones } = useStore();
  const [f, setF] = useState({ desde: sumarDias(hoyISO(), -30), hasta: hoyISO(), metodo: "", estado: "" });
  const [ver, setVer] = useState<number | null>(null);
  const enRango = (fecha: string) => (!f.desde || fecha >= f.desde) && (!f.hasta || fecha <= f.hasta);
  const todos = bd.reservas.map((r) => detalleReserva(bd, r)).filter((x) => x.pago && (!f.metodo || x.pago.metodo === f.metodo));

  const filas = todos.filter((x) => enRango(x.pago!.fecha) && (!f.estado || x.pago!.estado === f.estado)).sort((a, b) => b.pago!.fecha.localeCompare(a.pago!.fecha) || b.pago!.idPago - a.pago!.idPago);
  // La liquidación toma cada cobro y cada reembolso en su propia fecha
  const cobros = todos.filter((x) => x.pago!.estado === "Confirmado" && enRango(x.pago!.fecha));
  const devoluciones = todos.filter((x) => x.reembolso && enRango(x.reembolso.fecha));
  const iva = (monto: number, pct = bd.complejo.ivaPct) => monto - Math.round(monto / (1 + pct / 100));
  const resumen = (metodo?: string) => {
    const c = cobros.filter((x) => !metodo || x.pago!.metodo === metodo), d = devoluciones.filter((x) => !metodo || x.pago!.metodo === metodo);
    const bruto = c.reduce((s, x) => s + x.total, 0), reembolsos = d.reduce((s, x) => s + x.reembolso!.monto, 0);
    return { n: c.length, bruto, reembolsos, neto: bruto - reembolsos,
      iva: c.reduce((s, x) => s + iva(x.total, x.comprobante?.ivaPct), 0) - d.reduce((s, x) => s + iva(x.reembolso!.monto, x.comprobante?.ivaPct), 0) };
  };
  const total = resumen();
  const pendiente = todos.filter((x) => x.pago!.estado === "Pendiente" && enRango(x.pago!.fecha)).reduce((s, x) => s + x.total, 0);
  const periodo = `${f.desde ? formatFecha(f.desde) : "el inicio"} al ${f.hasta ? formatFecha(f.hasta) : "día de hoy"}`;
  const metodos = metodosPago.filter((m) => !f.metodo || m === f.metodo);

  return (
    <>
      <Encabezado titulo="Pagos y liquidación" texto="Los totales se recalculan con los filtros">
        <button className="btn-secundario" disabled={!filas.length} onClick={() => descargarCSV(`pagos_${hoyISO()}.csv`, [["Fecha", "Reserva", "Comprobante", "Cliente", "Método", "Estado", "Monto", "Reembolso"], ...filas.map((x) => [x.pago!.fecha, codigoReserva(x.reserva.idReserva), x.comprobante?.numero ?? "", x.cliente?.nombre ?? "", x.pago!.metodo, x.pago!.estado, x.total, x.reembolso?.monto ?? 0])])}><Download className="h-4 w-4" /> Exportar CSV</button>
        <button className="btn-primario" onClick={imprimir}><Printer className="h-4 w-4" /> Imprimir liquidación</button>
      </Encabezado>
      <div className="tarjeta mb-5 grid grid-cols-2 gap-3 p-4 lg:grid-cols-4">
        <Campo etiqueta="Desde"><input type="date" className="campo" value={f.desde} max={f.hasta || undefined} onChange={(e) => setF({ ...f, desde: e.target.value })} /></Campo>
        <Campo etiqueta="Hasta"><input type="date" className="campo" value={f.hasta} min={f.desde || undefined} onChange={(e) => setF({ ...f, hasta: e.target.value })} /></Campo>
        <Campo etiqueta="Método"><select className="campo" value={f.metodo} onChange={(e) => setF({ ...f, metodo: e.target.value })}><option value="">Todos</option>{metodosPago.map((m) => <option key={m}>{m}</option>)}</select></Campo>
        <Campo etiqueta="Estado (solo la lista)"><select className="campo" value={f.estado} onChange={(e) => setF({ ...f, estado: e.target.value })}><option value="">Todos</option>{["Pendiente", "Confirmado", "Rechazado", "Anulado"].map((m) => <option key={m}>{m}</option>)}</select></Campo>
      </div>
      <section className="imprimible tarjeta mb-5 overflow-x-auto p-5">
        <h2 className="font-semibold">Liquidación de {bd.complejo.razonSocial}</h2>
        <p className="mb-3 text-sm text-gray-600">Del {periodo}</p>
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-gray-300 text-xs text-gray-600"><th className="py-2 text-left">Método</th>{["Cobros", "Bruto", "Reembolsos", "Neto", "IVA incluido"].map((t) => <th key={t} className="whitespace-nowrap py-2 pl-4 text-right">{t}</th>)}</tr></thead>
          <tbody>{metodos.map((m) => { const r = resumen(m); return <tr key={m} className="border-b border-gray-100"><td className="py-2">{m}</td><td className="text-right">{r.n}</td>{[r.bruto, r.reembolsos, r.neto, r.iva].map((v, i) => <td key={i} className="whitespace-nowrap pl-4 text-right">{formatMoneda(v)}</td>)}</tr>; })}</tbody>
          <tfoot><tr className="font-bold"><td className="pt-2.5">Total</td><td className="pt-2.5 text-right">{total.n}</td>{[total.bruto, total.reembolsos, total.neto, total.iva].map((v, i) => <td key={i} className="whitespace-nowrap pl-4 pt-2.5 text-right">{formatMoneda(v)}</td>)}</tr></tfoot>
        </table>
        <p className="mt-3 text-sm text-gray-600">Pendiente de cobro en el período: <strong className="text-amber-800">{formatMoneda(pendiente)}</strong></p>
      </section>
      <section className="tarjeta overflow-hidden">
        <Tabla columnas={[{ titulo: "Fecha" }, { titulo: "Cliente" }, { titulo: "Comprobante" }, { titulo: "Método" }, { titulo: "Monto", derecha: true }, { titulo: "Estado" }, { titulo: "", derecha: true }]} vacio={<Vacio texto="No hay pagos con esos filtros." />}
          filas={filas.map((x) => ({ id: x.reserva.idReserva, celdas: [
            <span className="whitespace-nowrap">{formatFecha(x.pago!.fecha)}</span>, <span className="font-medium">{x.cliente?.nombre}</span>, <span className="whitespace-nowrap font-mono text-xs">{x.comprobante?.numero ?? "Sin emitir"}</span>, x.pago!.metodo,
            <><strong>{formatMoneda(x.total)}</strong>{x.reembolso && <span className="block text-xs text-rose-700">− {formatMoneda(x.reembolso.monto)}</span>}</>, <Estado valor={x.pago!.estado} />,
            <span className="flex justify-end gap-1.5">{x.pago!.estado === "Pendiente" && <BotonIcono titulo="Confirmar pago" tono="verde" onClick={() => acciones.confirmarPago(x.reserva.idReserva)}><Check className="h-4 w-4" /></BotonIcono>}<BotonIcono titulo="Ver reserva" onClick={() => setVer(x.reserva.idReserva)}><Eye className="h-4 w-4" /></BotonIcono></span>,
          ] }))} />
      </section>
      {ver !== null && <DetalleReserva idReserva={ver} onClose={() => setVer(null)} />}
    </>
  );
}

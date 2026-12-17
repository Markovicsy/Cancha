import { useState } from "react";
import { Download, Eye, FilterX } from "lucide-react";
import { detalleReserva } from "@/logica";
import { useStore } from "@/store";
import type { Reserva } from "@/types";
import { codigoReserva, descargarCSV, formatFecha, formatMoneda, hoyISO, normalizar } from "@/utils";
import { BotonIcono, Campo, Estado, Tabla, Vacio } from "@/components/ui";
import DetalleReserva from "@/components/DetalleReserva";

const sinFiltros = { texto: "", estado: "", pago: "", deporte: "", cancha: "", desde: "", hasta: "" };
type Filtros = typeof sinFiltros;

/** Tabla de reservas con filtros combinables; la usan el cliente y el administrador */
export default function ListaReservas({ reservas, admin = false }: { reservas: Reserva[]; admin?: boolean }) {
  const { bd } = useStore();
  const [f, setF] = useState<Filtros>(sinFiltros);
  const [ver, setVer] = useState<number | null>(null);
  const poner = (c: keyof Filtros) => (e: { target: { value: string } }) => setF({ ...f, [c]: e.target.value, ...(c === "deporte" ? { cancha: "" } : {}) });
  const hoy = hoyISO();

  const filas = reservas.map((r) => detalleReserva(bd, r)).filter(({ reserva: r, cancha, cliente, pago, comprobante }) => {
    const texto = normalizar([codigoReserva(r.idReserva), cancha?.nombre, comprobante?.numero, admin ? `${cliente?.nombre} ${cliente?.telefono} ${cliente?.email}` : ""].join(" "));
    return (
      texto.includes(normalizar(f.texto)) && (!f.estado || r.estado === f.estado) && (!f.pago || pago?.estado === f.pago) &&
      (!f.deporte || cancha?.idDeporte === Number(f.deporte)) && (!f.cancha || r.idCancha === Number(f.cancha)) &&
      (!f.desde || r.fecha >= f.desde) && (!f.hasta || r.fecha <= f.hasta)
    );
  }).sort((a, b) => (b.reserva.fecha + b.reserva.horaInicio).localeCompare(a.reserva.fecha + a.reserva.horaInicio));

  const hayFiltros = Object.values(f).some(Boolean);
  const rapidos: [string, Partial<Filtros>][] = [["Todas", {}], ["Hoy", { desde: hoy, hasta: hoy }], ["Próximas", { desde: hoy }], ["Pago pendiente", { pago: "Pendiente" }]];
  const exportar = () => descargarCSV(`reservas_${hoy}.csv`, [
    ["Reserva", "Cliente", "Cancha", "Fecha", "Inicio", "Fin", "Total", "Estado", "Pago", "Método", "Comprobante"],
    ...filas.map((x) => [codigoReserva(x.reserva.idReserva), x.cliente?.nombre ?? "", x.cancha?.nombre ?? "", x.reserva.fecha, x.reserva.horaInicio, x.reserva.horaFin, x.total, x.reserva.estado, x.pago?.estado ?? "", x.pago?.metodo ?? "", x.comprobante?.numero ?? ""]),
  ]);

  return (
    <section className="tarjeta overflow-hidden">
      <div className="space-y-3 border-b border-gray-200 p-4">
        <div className="flex flex-wrap gap-2">
          {rapidos.map(([nombre, valor]) => {
            const activo = JSON.stringify({ ...sinFiltros, ...valor }) === JSON.stringify(f);
            return <button key={nombre} aria-pressed={activo} onClick={() => setF({ ...sinFiltros, ...valor })} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition ${activo ? "bg-gray-900 text-white ring-gray-900" : "bg-white text-gray-700 ring-gray-300 hover:bg-gray-50"}`}>{nombre}</button>;
          })}
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          <Campo etiqueta="Buscar" className="col-span-2 md:col-span-1"><input className="campo" value={f.texto} onChange={poner("texto")} placeholder={admin ? "Cliente, código…" : "Cancha, código…"} /></Campo>
          <Campo etiqueta="Estado"><select className="campo" value={f.estado} onChange={poner("estado")}><option value="">Todos</option>{["Pendiente", "Confirmada", "Finalizada", "Cancelada"].map((x) => <option key={x}>{x}</option>)}</select></Campo>
          <Campo etiqueta="Pago"><select className="campo" value={f.pago} onChange={poner("pago")}><option value="">Todos</option>{["Pendiente", "Confirmado", "Rechazado", "Anulado"].map((x) => <option key={x}>{x}</option>)}</select></Campo>
          <Campo etiqueta="Deporte"><select className="campo" value={f.deporte} onChange={poner("deporte")}><option value="">Todos</option>{bd.deportes.map((x) => <option key={x.idDeporte} value={x.idDeporte}>{x.nombre}</option>)}</select></Campo>
          <Campo etiqueta="Cancha"><select className="campo" value={f.cancha} onChange={poner("cancha")}><option value="">Todas</option>{bd.canchas.filter((c) => !f.deporte || c.idDeporte === Number(f.deporte)).map((x) => <option key={x.idCancha} value={x.idCancha}>{x.nombre}</option>)}</select></Campo>
          <Campo etiqueta="Desde"><input type="date" className="campo" value={f.desde} max={f.hasta || undefined} onChange={poner("desde")} /></Campo>
          <Campo etiqueta="Hasta"><input type="date" className="campo" value={f.hasta} min={f.desde || undefined} onChange={poner("hasta")} /></Campo>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
          <span aria-live="polite">{filas.length} de {reservas.length} reservas</span>
          <div className="flex gap-2">
            {hayFiltros && <button className="btn-secundario !py-2" onClick={() => setF(sinFiltros)}><FilterX className="h-4 w-4" /> Limpiar filtros</button>}
            <button className="btn-secundario !py-2" disabled={!filas.length} onClick={exportar}><Download className="h-4 w-4" /> Exportar CSV</button>
          </div>
        </div>
      </div>
      <Tabla
        columnas={[{ titulo: "Reserva" }, ...(admin ? [{ titulo: "Cliente" }] : []), { titulo: "Cancha" }, { titulo: "Turno" }, { titulo: "Total", derecha: true }, { titulo: "Estado" }, { titulo: "Pago" }, { titulo: "", derecha: true }]}
        vacio={<Vacio texto={reservas.length ? "Ninguna reserva coincide con los filtros." : "Todavía no hay reservas."}>{hayFiltros && <button className="btn-secundario" onClick={() => setF(sinFiltros)}>Limpiar filtros</button>}</Vacio>}
        filas={filas.map(({ reserva: r, cancha, cliente, pago, total }) => ({
          id: r.idReserva,
          celdas: [
            <span className="whitespace-nowrap font-mono text-xs">{codigoReserva(r.idReserva)}</span>,
            ...(admin ? [<><span className="font-medium">{cliente?.nombre}</span><span className="block whitespace-nowrap text-xs text-gray-500">{cliente?.telefono}</span></>] : []),
            <span className="font-medium">{cancha?.nombre ?? "—"}</span>,
            <span className="whitespace-nowrap">{formatFecha(r.fecha)}<span className="block text-xs text-gray-500">{r.horaInicio} a {r.horaFin}</span></span>,
            <span className="font-semibold">{formatMoneda(total)}</span>,
            <Estado valor={r.estado} />,
            pago ? <><Estado valor={pago.estado} /><span className="mt-0.5 block text-xs text-gray-500">{pago.metodo}</span></> : "—",
            <BotonIcono titulo={`Ver ${codigoReserva(r.idReserva)}`} onClick={() => setVer(r.idReserva)}><Eye className="h-4 w-4" /></BotonIcono>,
          ],
        }))}
      />
      {ver !== null && <DetalleReserva idReserva={ver} onClose={() => setVer(null)} />}
    </section>
  );
}

import { useState } from "react";
import { Check, ChevronRight, Plus } from "lucide-react";
import { detalleReserva } from "@/logica";
import { useStore } from "@/store";
import { formatFecha, formatMoneda, hoyISO } from "@/utils";
import { Encabezado, Estado, Vacio } from "@/components/ui";
import DetalleReserva from "@/components/DetalleReserva";
import FormularioReserva from "@/components/FormularioReserva";

export default function Panel() {
  const { bd, acciones } = useStore();
  const [ver, setVer] = useState<number | null>(null);
  const [nueva, setNueva] = useState(false);
  const hoy = hoyISO();
  const todas = bd.reservas.map((r) => detalleReserva(bd, r));
  const deHoy = todas.filter((x) => x.reserva.fecha === hoy && x.reserva.estado !== "Cancelada").sort((a, b) => a.reserva.horaInicio.localeCompare(b.reserva.horaInicio));
  const porCobrar = todas.filter((x) => x.pago?.estado === "Pendiente").sort((a, b) => a.reserva.fecha.localeCompare(b.reserva.fecha));
  const mes = hoy.slice(0, 7);
  const cobrado = todas.filter((x) => x.pago?.estado === "Confirmado" && x.pago.fecha.startsWith(mes)).reduce((s, x) => s + x.total, 0);
  const devuelto = bd.reembolsos.filter((x) => x.fecha.startsWith(mes)).reduce((s, x) => s + x.monto, 0);
  const activas = bd.canchas.filter((c) => c.estado === "Activa").length;
  const datos = [
    { t: "Turnos de hoy", v: String(deHoy.length), s: formatFecha(hoy), r: "agenda" },
    { t: "Pagos por confirmar", v: String(porCobrar.length), s: formatMoneda(porCobrar.reduce((s, x) => s + x.total, 0)), r: "liquidacion" },
    { t: "Ingreso neto del mes", v: formatMoneda(cobrado - devuelto), s: `${formatMoneda(devuelto)} en reembolsos`, r: "liquidacion" },
    { t: "Canchas habilitadas", v: `${activas} de ${bd.canchas.length}`, s: `${bd.clientes.length} clientes registrados`, r: "canchas" },
  ];
  return (
    <>
      <Encabezado titulo="Panel" texto="Lo que hay que atender hoy"><button className="btn-primario" onClick={() => setNueva(true)}><Plus className="h-4 w-4" /> Nueva reserva</button></Encabezado>
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {datos.map((d) => (
          <a key={d.t} href={`#/${d.r}`} className="tarjeta p-4 transition hover:border-emerald-600">
            <p className="text-sm text-gray-600">{d.t}</p><p className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">{d.v}</p><p className="mt-0.5 text-xs text-gray-500">{d.s}</p>
          </a>
        ))}
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className="tarjeta">
          <h2 className="border-b border-gray-200 px-4 py-3 font-semibold">Pagos por confirmar</h2>
          {!porCobrar.length && <Vacio texto="No hay pagos pendientes." />}
          <ul className="divide-y divide-gray-100">
            {porCobrar.map((x) => (
              <li key={x.reserva.idReserva} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <button className="min-w-0 text-left hover:underline" onClick={() => setVer(x.reserva.idReserva)}><span className="block font-medium">{x.cliente?.nombre}</span><span className="block truncate text-gray-600">{x.cancha?.nombre}, {formatFecha(x.reserva.fecha)} · {x.pago?.metodo}</span></button>
                <span className="flex items-center gap-3"><strong className="tabular-nums">{formatMoneda(x.total)}</strong><button className="btn-primario !px-3 !py-2" onClick={() => acciones.confirmarPago(x.reserva.idReserva)}><Check className="h-4 w-4" /> Confirmar</button></span>
              </li>
            ))}
          </ul>
        </section>
        <section className="tarjeta">
          <h2 className="border-b border-gray-200 px-4 py-3 font-semibold">Turnos de hoy</h2>
          {!deHoy.length && <Vacio texto="No hay turnos para hoy." />}
          <ul className="divide-y divide-gray-100">
            {deHoy.map((x) => (
              <li key={x.reserva.idReserva}><button className="flex w-full items-center gap-4 px-4 py-3 text-left text-sm hover:bg-gray-50" onClick={() => setVer(x.reserva.idReserva)}>
                <span className="font-semibold tabular-nums">{x.reserva.horaInicio}</span><span className="flex-1"><span className="block font-medium">{x.cancha?.nombre}</span><span className="text-gray-600">{x.cliente?.nombre}</span></span><Estado valor={x.reserva.estado} /><ChevronRight className="h-4 w-4 text-gray-400" />
              </button></li>
            ))}
          </ul>
        </section>
      </div>
      {ver !== null && <DetalleReserva idReserva={ver} onClose={() => setVer(null)} />}
      {nueva && <FormularioReserva onClose={() => setNueva(false)} onCreada={(id) => { setNueva(false); setVer(id); }} />}
    </>
  );
}

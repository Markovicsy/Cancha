import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { clientesVista, horasDeInicio, problemaDelTurno, reservaEnConflicto } from "@/logica";
import { useStore } from "@/store";
import { aHora, aMinutos, formatFecha, hoyISO, sumarDias } from "@/utils";
import { Encabezado, Vacio } from "@/components/ui";
import DetalleReserva from "@/components/DetalleReserva";
import FormularioReserva from "@/components/FormularioReserva";

const color = { Pendiente: "bg-amber-100 text-amber-900 ring-amber-300", Confirmada: "bg-emerald-100 text-emerald-900 ring-emerald-300", Finalizada: "bg-sky-100 text-sky-900 ring-sky-300", Cancelada: "" };

export default function Agenda() {
  const { bd } = useStore();
  const [fecha, setFecha] = useState(hoyISO());
  const [ver, setVer] = useState<number | null>(null);
  const [nueva, setNueva] = useState<{ idCancha: number; inicio: string } | null>(null);
  const horas = fecha ? horasDeInicio(bd, fecha) : [];
  const clientes = clientesVista(bd);
  return (
    <>
      <Encabezado titulo="Agenda" texto={fecha ? formatFecha(fecha) : "Elegí una fecha"}>
        <button className="btn-secundario !px-3" aria-label="Día anterior" disabled={!fecha} onClick={() => setFecha(sumarDias(fecha, -1))}><ChevronLeft className="h-4 w-4" /></button>
        <input type="date" aria-label="Fecha" className="campo !w-auto" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        <button className="btn-secundario !px-3" aria-label="Día siguiente" disabled={!fecha} onClick={() => setFecha(sumarDias(fecha, 1))}><ChevronRight className="h-4 w-4" /></button>
        <button className="btn-secundario" onClick={() => setFecha(hoyISO())}>Hoy</button>
      </Encabezado>
      <section className="tarjeta overflow-x-auto">
        {!horas.length ? <Vacio texto="El complejo está cerrado ese día." /> : (
          <table className="w-full min-w-[820px] table-fixed border-collapse text-sm">
            <thead><tr><th className="sticky left-0 z-10 w-16 bg-white p-2"><span className="sr-only">Hora</span></th>{bd.canchas.map((c) => <th key={c.idCancha} className="border-l border-gray-200 p-2 text-left text-xs font-semibold">{c.nombre}{c.estado !== "Activa" && <span className="block font-normal text-amber-800">{c.estado}</span>}</th>)}</tr></thead>
            <tbody>
              {horas.map((h) => {
                const fin = aHora(aMinutos(h) + 60);
                return (
                  <tr key={h} className="border-t border-gray-200">
                    <th className="sticky left-0 z-10 bg-white p-2 text-right text-xs font-medium tabular-nums text-gray-600">{h}</th>
                    {bd.canchas.map((c) => {
                      const r = reservaEnConflicto(bd, c.idCancha, fecha, h, fin);
                      const libre = !r && !problemaDelTurno(bd, c.idCancha, fecha, h, fin);
                      return (
                        <td key={c.idCancha} className={`h-12 border-l border-gray-200 p-1 ${!r && !libre ? "bg-gray-50" : ""}`}>
                          {r ? <button onClick={() => setVer(r.idReserva)} className={`h-full w-full truncate rounded-lg px-2 py-1 text-left text-xs font-medium ring-1 ${color[r.estado]}`}>{clientes.find((x) => x.idCliente === r.idCliente)?.nombre}<span className="block font-normal">{r.horaInicio} a {r.horaFin}</span></button>
                            : libre && <button onClick={() => setNueva({ idCancha: c.idCancha, inicio: h })} aria-label={`Reservar ${c.nombre} a las ${h}`} className="h-full w-full rounded-lg text-xs text-transparent transition hover:bg-emerald-50 hover:text-emerald-800 focus:text-emerald-800">+ Reservar</button>}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
      {ver !== null && <DetalleReserva idReserva={ver} onClose={() => setVer(null)} />}
      {nueva && <FormularioReserva idCancha={nueva.idCancha} inicio={nueva.inicio} fecha={fecha} onClose={() => setNueva(null)} onCreada={(id) => { setNueva(null); setVer(id); }} />}
    </>
  );
}

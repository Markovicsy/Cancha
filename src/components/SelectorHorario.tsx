import { duracionesDisponibles } from "@/data";
import { horarioDe, horasDeInicio, problemaDelTurno } from "@/logica";
import { useStore } from "@/store";
import { aHora, aMinutos } from "@/utils";

/** Muestra los turnos del día y deshabilita los ocupados, los que pasaron y los que no entran */
export default function SelectorHorario({ idCancha, fecha, inicio, duracion, excluir, duracionFija, onInicio, onDuracion }: {
  idCancha: number; fecha: string; inicio: string; duracion: number; excluir?: number; duracionFija?: boolean;
  onInicio: (h: string) => void; onDuracion?: (d: number) => void;
}) {
  const { bd } = useStore();
  const horas = fecha ? horasDeInicio(bd, fecha) : [];
  if (fecha && !horarioDe(bd, fecha)?.abierto) return <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">El complejo está cerrado ese día. Elegí otra fecha.</p>;
  const problema = (h: string, d: number) => problemaDelTurno(bd, idCancha, fecha, h, aHora(aMinutos(h) + d * 60), excluir);
  const minima = duracionFija ? duracion : 1;
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-gray-700">Hora de inicio</legend>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {horas.map((h) => {
            const no = problema(h, minima);
            return (
              <button key={h} type="button" disabled={!!no} title={no ?? "Libre"} aria-pressed={inicio === h} onClick={() => onInicio(h)}
                className={`rounded-lg border py-2 text-sm font-medium tabular-nums transition ${inicio === h ? "border-emerald-700 bg-emerald-700 text-white" : no ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400 line-through" : "border-gray-300 bg-white text-gray-800 hover:border-emerald-600 hover:bg-emerald-50"}`}>{h}</button>
            );
          })}
        </div>
        <p className="mt-1.5 text-xs text-gray-500">Los horarios tachados están ocupados o ya pasaron.</p>
      </fieldset>
      {inicio && onDuracion && (
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-gray-700">Duración</legend>
          <div className="flex flex-wrap gap-2">
            {duracionesDisponibles.map((d) => {
              const no = problema(inicio, d);
              return (
                <button key={d} type="button" disabled={!!no} title={no ?? undefined} aria-pressed={duracion === d} onClick={() => onDuracion(d)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${duracion === d ? "border-emerald-700 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-700" : no ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400" : "border-gray-300 hover:border-emerald-600"}`}>
                  {String(d).replace(".", ",")} h
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
}

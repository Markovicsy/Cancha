import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useStore } from "@/store";
import { Campo, Casilla, Confirmar, Encabezado } from "@/components/ui";

const dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export default function Configuracion() {
  const { bd, acciones } = useStore();
  const [c, setC] = useState(bd.complejo);
  const [horarios, setHorarios] = useState(bd.horarios);
  const [reiniciar, setReiniciar] = useState(false);
  const texto = (k: "nombre" | "razonSocial" | "ruc" | "direccion" | "telefono", e: string, max: number) => <Campo etiqueta={e}><input className="campo" maxLength={max} value={c[k]} onChange={(ev) => setC({ ...c, [k]: ev.target.value })} /></Campo>;
  const numero = (k: "ivaPct" | "horasCancelacion" | "reembolsoTardioPct", e: string) => <Campo etiqueta={e}><input type="number" min={0} className="campo" value={c[k]} onChange={(ev) => setC({ ...c, [k]: Number(ev.target.value) })} /></Campo>;
  return (
    <>
      <Encabezado titulo="Configuración" texto="Datos que usan los comprobantes, la agenda y los reembolsos"><button className="btn-primario" onClick={() => acciones.guardarComplejo(c, horarios)}>Guardar cambios</button></Encabezado>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className="tarjeta space-y-4 p-5">
          <h2 className="font-semibold">Complejo</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {texto("nombre", "Nombre comercial", 100)}{texto("razonSocial", "Razón social", 120)}{texto("ruc", "RUC", 20)}{texto("telefono", "Teléfono", 25)}{texto("direccion", "Dirección", 150)}
          </div>
          <h2 className="pt-2 font-semibold">Impuestos y cancelaciones</h2>
          <div className="grid gap-4 sm:grid-cols-3">{numero("ivaPct", "IVA (%)")}{numero("horasCancelacion", "Horas para reembolso total")}{numero("reembolsoTardioPct", "Reembolso tardío (%)")}</div>
        </section>
        <section className="tarjeta p-5">
          <h2 className="mb-3 font-semibold">Horario de atención</h2>
          <ul className="divide-y divide-gray-100">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => {
              const h = horarios.find((x) => x.dia === d)!;
              const poner = (p: Partial<typeof h>) => setHorarios(horarios.map((x) => (x.dia === d ? { ...x, ...p } : x)));
              return (
                <li key={d} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="w-32"><Casilla etiqueta={dias[d]} marcada={h.abierto} onChange={(abierto) => poner({ abierto })} /></span>
                  <span className="flex items-center gap-2 text-sm"><input type="time" step={3600} aria-label={`Apertura ${dias[d]}`} disabled={!h.abierto} className="campo !w-auto" value={h.apertura} onChange={(e) => poner({ apertura: e.target.value })} /> a <input type="time" step={3600} aria-label={`Cierre ${dias[d]}`} disabled={!h.abierto} className="campo !w-auto" value={h.cierre} onChange={(e) => poner({ cierre: e.target.value })} /></span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <section className="tarjeta mt-5 flex flex-wrap items-center justify-between gap-3 p-5">
        <div><h2 className="font-semibold">Datos de ejemplo</h2><p className="text-sm text-gray-600">Borra los cambios y vuelve a cargar los datos iniciales.</p></div>
        <button className="btn-secundario" onClick={() => setReiniciar(true)}><RotateCcw className="h-4 w-4" /> Restablecer</button>
      </section>
      {reiniciar && <Confirmar titulo="Restablecer los datos" texto="Se pierden las reservas, los clientes y los cambios que hayas cargado en este navegador." accion="Restablecer" onClose={() => setReiniciar(false)} onConfirmar={() => { acciones.restablecer(); window.location.hash = "#/panel"; }} />}
    </>
  );
}

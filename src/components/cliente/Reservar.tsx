import { useState } from "react";
import { FilterX, Home, Sun, Users } from "lucide-react";
import { iniciosLibres } from "@/logica";
import { useStore } from "@/store";
import { formatFecha, formatMoneda, hoyISO, normalizar } from "@/utils";
import { Campo, Encabezado, Foto, Vacio } from "@/components/ui";
import FormularioReserva from "@/components/FormularioReserva";
import ModalComprobante from "@/components/ModalComprobante";

export default function Reservar() {
  const { bd, usuario } = useStore();
  const idCliente = bd.clientes.find((c) => c.idUsuario === usuario?.idUsuario)?.idCliente;
  const inicial = { texto: "", deporte: 0, superficie: 0, techada: "", hora: "", orden: "nombre" };
  const [f, setF] = useState(inicial);
  const [fecha, setFecha] = useState(hoyISO());
  const [reservar, setReservar] = useState<{ idCancha: number; inicio: string } | null>(null);
  const [creada, setCreada] = useState<number | null>(null);

  const canchas = bd.canchas.filter((c) => c.estado === "Activa" &&
    normalizar(c.nombre).includes(normalizar(f.texto)) && (!f.deporte || c.idDeporte === f.deporte) &&
    (!f.superficie || c.idSuperficie === f.superficie) && (!f.techada || c.techada === (f.techada === "si")))
    .map((c) => ({ ...c, libres: fecha ? iniciosLibres(bd, c.idCancha, fecha) : [] }))
    .filter((c) => !f.hora || c.libres.includes(f.hora))
    .sort((a, b) => (f.orden === "precio" ? a.precioHora - b.precioHora : a.nombre.localeCompare(b.nombre)));
  const horas = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, "0")}:00`).filter((h) => bd.horarios.some((x) => x.abierto && x.apertura <= h && h < x.cierre));

  return (
    <>
      <Encabezado titulo="Reservá tu cancha" texto="Elegí el día y tocá un horario libre" />
      <div className="mb-4 flex gap-3 overflow-x-auto pb-1">
        {[{ idDeporte: 0, nombre: "Todos", imagen: "" }, ...bd.deportes].map((d) => (
          <button key={d.idDeporte} aria-pressed={f.deporte === d.idDeporte} onClick={() => setF({ ...f, deporte: d.idDeporte })}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${f.deporte === d.idDeporte ? "bg-emerald-700 text-white ring-emerald-700" : "bg-white text-gray-700 ring-gray-300 hover:bg-gray-50"}`}>{d.nombre}</button>
        ))}
      </div>
      <div className="tarjeta mb-5 grid grid-cols-2 gap-3 p-4 md:grid-cols-3 lg:grid-cols-6">
        <Campo etiqueta="Fecha"><input type="date" className="campo" min={hoyISO()} value={fecha} onChange={(e) => setFecha(e.target.value)} /></Campo>
        <Campo etiqueta="Libre a las"><select className="campo" value={f.hora} onChange={(e) => setF({ ...f, hora: e.target.value })}><option value="">Cualquier hora</option>{horas.map((h) => <option key={h}>{h}</option>)}</select></Campo>
        <Campo etiqueta="Superficie"><select className="campo" value={f.superficie} onChange={(e) => setF({ ...f, superficie: Number(e.target.value) })}><option value={0}>Todas</option>{bd.superficies.map((s) => <option key={s.idSuperficie} value={s.idSuperficie}>{s.nombre}</option>)}</select></Campo>
        <Campo etiqueta="Techo"><select className="campo" value={f.techada} onChange={(e) => setF({ ...f, techada: e.target.value })}><option value="">Indistinto</option><option value="si">Techada</option><option value="no">Al aire libre</option></select></Campo>
        <Campo etiqueta="Buscar"><input className="campo" value={f.texto} placeholder="Nombre" onChange={(e) => setF({ ...f, texto: e.target.value })} /></Campo>
        <Campo etiqueta="Ordenar por"><select className="campo" value={f.orden} onChange={(e) => setF({ ...f, orden: e.target.value })}><option value="nombre">Nombre</option><option value="precio">Menor precio</option></select></Campo>
      </div>
      <p className="mb-3 text-sm text-gray-600" aria-live="polite">{canchas.length} {canchas.length === 1 ? "cancha" : "canchas"}{fecha && ` para el ${formatFecha(fecha)}`}</p>
      {!canchas.length && <div className="tarjeta"><Vacio texto="No hay canchas con esos filtros."><button className="btn-secundario" onClick={() => setF(inicial)}><FilterX className="h-4 w-4" /> Limpiar filtros</button></Vacio></div>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {canchas.map((c) => {
          const deporte = bd.deportes.find((d) => d.idDeporte === c.idDeporte);
          return (
            <article key={c.idCancha} className="tarjeta flex flex-col overflow-hidden">
              <Foto src={deporte?.imagen ?? ""} alt={`Cancha de ${deporte?.nombre}`} className="h-36 w-full" />
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><h2 className="font-semibold">{c.nombre}</h2><p className="text-sm text-gray-600">{deporte?.nombre} · {bd.superficies.find((s) => s.idSuperficie === c.idSuperficie)?.nombre}</p></div>
                  <p className="whitespace-nowrap text-right font-bold text-emerald-800">{formatMoneda(c.precioHora)}<span className="block text-xs font-normal text-gray-500">por hora</span></p>
                </div>
                <p className="flex gap-4 text-xs text-gray-600">
                  <span className="flex items-center gap-1">{c.techada ? <Home className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}{c.techada ? "Techada" : "Al aire libre"}</span>
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />Hasta {c.capacidad}</span>
                </p>
                <div className="mt-auto">
                  <p className="mb-1.5 text-xs font-medium text-gray-600">{c.libres.length ? `${c.libres.length} horarios libres` : "Sin horarios libres este día"}</p>
                  <div className="flex max-h-[76px] flex-wrap gap-1.5 overflow-y-auto">
                    {c.libres.map((h) => <button key={h} aria-label={`Reservar ${c.nombre} a las ${h}`} onClick={() => setReservar({ idCancha: c.idCancha, inicio: h })} className={`rounded-lg px-2.5 py-1.5 text-sm font-medium tabular-nums ring-1 transition hover:bg-emerald-700 hover:text-white ${h === f.hora ? "bg-emerald-700 text-white ring-emerald-700" : "bg-emerald-50 text-emerald-800 ring-emerald-200"}`}>{h}</button>)}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {reservar && idCliente && <FormularioReserva idClienteFijo={idCliente} idCancha={reservar.idCancha} inicio={reservar.inicio} fecha={fecha} onClose={() => setReservar(null)} onCreada={(id) => { setReservar(null); setCreada(id); }} />}
      {creada !== null && <ModalComprobante idReserva={creada} onClose={() => { setCreada(null); window.location.hash = "#/mis-reservas"; }} />}
    </>
  );
}

import { useState } from "react";
import { Check, ChevronRight, Minus, Plus, Tag } from "lucide-react";
import { metodosPago } from "@/data";
import { clientesVista, liquidar, problemaDelTurno, promocionVigente } from "@/logica";
import { useStore } from "@/store";
import type { DatosCliente, MetodoPago, Promocion } from "@/types";
import { aHora, aMinutos, emailValido, formatFecha, formatMoneda, hoyISO } from "@/utils";
import { Campo, Casilla, Foto, Modal } from "@/components/ui";
import Desglose from "@/components/Desglose";
import SelectorHorario from "@/components/SelectorHorario";

const avisoMetodo: Record<MetodoPago, string> = {
  Tarjeta: "Se acredita en el momento (pago simulado) y la reserva queda confirmada.",
  Transferencia: "La reserva queda pendiente hasta que el complejo confirme la transferencia.",
  Efectivo: "La reserva queda pendiente hasta que pagues en el complejo.",
};

export default function FormularioReserva({ idClienteFijo, idCancha: canchaInicial = 0, fecha: fechaInicial, inicio: inicioInicial = "", onClose, onCreada }: {
  idClienteFijo?: number; idCancha?: number; fecha?: string; inicio?: string; onClose: () => void; onCreada: (idReserva: number) => void;
}) {
  const { bd, acciones } = useStore();
  const clientes = clientesVista(bd).filter((c) => c.activo);
  const pasos = idClienteFijo ? ["Cancha y horario", "Extras", "Pago"] : ["Cliente", "Cancha y horario", "Extras", "Pago"];
  const [indice, setIndice] = useState(0);
  const [esNuevo, setEsNuevo] = useState(false);
  const [idCliente, setIdCliente] = useState(idClienteFijo ?? clientes[0]?.idCliente ?? 0);
  const [nuevo, setNuevo] = useState<DatosCliente>({ nombre: "", email: "", telefono: "", documento: "" });
  const [idDeporte, setIdDeporte] = useState(bd.canchas.find((c) => c.idCancha === canchaInicial)?.idDeporte ?? bd.deportes[0]?.idDeporte ?? 0);
  const [idCancha, setIdCancha] = useState(canchaInicial);
  const [fecha, setFecha] = useState(fechaInicial ?? hoyISO());
  const [inicio, setInicio] = useState(inicioInicial);
  const [duracion, setDuracion] = useState(1);
  const [cantidades, setCantidades] = useState<Record<number, number>>({});
  const [codigo, setCodigo] = useState("");
  const [promo, setPromo] = useState<Promocion | null>(null);
  const [metodo, setMetodo] = useState<MetodoPago>("Tarjeta");
  const [pagoRecibido, setPagoRecibido] = useState(false);
  const [error, setError] = useState("");

  const paso = pasos[indice];
  const cancha = bd.canchas.find((c) => c.idCancha === idCancha);
  const canchas = bd.canchas.filter((c) => c.idDeporte === idDeporte && c.estado === "Activa");
  const servicios = bd.servicios.filter((s) => s.activo && cancha && s.idDeportes.includes(cancha.idDeporte));
  const fin = inicio ? aHora(aMinutos(inicio) + duracion * 60) : "";
  const elegidos = servicios.filter((s) => cantidades[s.idServicio] > 0).map((s) => ({ idServicio: s.idServicio, cantidad: cantidades[s.idServicio], precioUnitario: s.precio }));
  const calculo = { precioHora: cancha?.precioHora ?? 0, horaInicio: inicio || "00:00", horaFin: fin || "00:00", servicios: elegidos, descuentoPct: promo?.porcentaje ?? 0 };
  const total = liquidar(calculo, bd.complejo.ivaPct).total;

  const elegirInicio = (h: string) => {
    setInicio(h);
    if (problemaDelTurno(bd, idCancha, fecha, h, aHora(aMinutos(h) + duracion * 60))) setDuracion(1);
  };

  const validar = (): string => {
    if (paso === "Cliente") {
      if (!esNuevo) return idCliente ? "" : "Elegí un cliente.";
      if (nuevo.nombre.trim().length < 3) return "Ingresá nombre y apellido.";
      if (nuevo.telefono.replace(/\D/g, "").length < 6) return "Ingresá un teléfono válido.";
      if (nuevo.email.trim() && !emailValido(nuevo.email.trim())) return "El email no es válido.";
    }
    if (paso === "Cancha y horario") return problemaDelTurno(bd, idCancha, fecha, inicio, fin) ?? "";
    return "";
  };
  const avanzar = () => {
    const e = validar();
    setError(e);
    if (!e) setIndice(indice + 1);
  };
  const aplicarCodigo = () => {
    const p = promocionVigente(bd, codigo);
    setPromo(p ?? null);
    setError(p ? "" : "Ese código no existe o está vencido.");
  };
  const confirmar = () => {
    const r = acciones.crearReserva({
      cliente: esNuevo ? { nuevo } : { id: idCliente }, idCancha, fecha, horaInicio: inicio, horaFin: fin,
      servicios: elegidos.map(({ idServicio, cantidad }) => ({ idServicio, cantidad })),
      codigoPromocion: promo?.codigo ?? "", metodo, pagoRecibido,
    });
    if (r.ok && r.id) onCreada(r.id);
    else setError(r.mensaje);
  };

  return (
    <Modal titulo="Nueva reserva" subtitulo={`Paso ${indice + 1} de ${pasos.length}: ${paso}`} ancho="max-w-xl" onClose={onClose} pie={<>
      {inicio && cancha && <p className="mr-auto text-sm text-gray-600">Total <strong className="text-base text-gray-900">{formatMoneda(total)}</strong></p>}
      <button className="btn-secundario" onClick={() => { setError(""); if (indice) setIndice(indice - 1); else onClose(); }}>{indice ? "Atrás" : "Cancelar"}</button>
      {indice < pasos.length - 1
        ? <button className="btn-primario" onClick={avanzar}>Continuar <ChevronRight className="h-4 w-4" /></button>
        : <button className="btn-primario" onClick={confirmar}><Check className="h-4 w-4" /> {metodo === "Tarjeta" ? "Pagar y reservar" : "Confirmar reserva"}</button>}
    </>}>
      <div className="mb-4 flex gap-1.5" aria-hidden="true">{pasos.map((p, i) => <span key={p} className={`h-1.5 flex-1 rounded-full ${i <= indice ? "bg-emerald-700" : "bg-gray-200"}`} />)}</div>
      {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">{error}</p>}

      {paso === "Cliente" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
            {[false, true].map((v) => <button key={String(v)} aria-pressed={esNuevo === v} onClick={() => setEsNuevo(v)} className={`rounded-lg py-2 text-sm font-medium ${esNuevo === v ? "bg-white shadow-sm" : "text-gray-600"}`}>{v ? "Cliente nuevo" : "Cliente registrado"}</button>)}
          </div>
          {esNuevo ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {([["nombre", "Nombre y apellido"], ["telefono", "Teléfono"], ["email", "Email (opcional)"], ["documento", "CI o RUC (opcional)"]] as const).map(([c, e]) => (
                <Campo key={c} etiqueta={e}><input className="campo" value={nuevo[c]} onChange={(ev) => setNuevo({ ...nuevo, [c]: ev.target.value })} /></Campo>
              ))}
            </div>
          ) : (
            <Campo etiqueta="Cliente">
              <select className="campo" value={idCliente} onChange={(e) => setIdCliente(Number(e.target.value))}>
                {!clientes.length && <option value={0}>No hay clientes activos</option>}
                {clientes.map((c) => <option key={c.idCliente} value={c.idCliente}>{c.nombre} · {c.telefono}</option>)}
              </select>
            </Campo>
          )}
        </div>
      )}

      {paso === "Cancha y horario" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {bd.deportes.map((d) => (
              <button key={d.idDeporte} aria-pressed={d.idDeporte === idDeporte} onClick={() => { if (d.idDeporte === idDeporte) return; setIdDeporte(d.idDeporte); setIdCancha(0); setInicio(""); setCantidades({}); }}
                className={`overflow-hidden rounded-xl border text-left transition ${d.idDeporte === idDeporte ? "border-emerald-700 ring-2 ring-emerald-200" : "border-gray-200 hover:border-gray-400"}`}>
                <Foto src={d.imagen} alt="" className="h-14 w-full" /><span className="block px-2.5 py-1.5 text-sm font-semibold">{d.nombre}</span>
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {!canchas.length && <p className="rounded-xl bg-gray-100 p-3 text-sm text-gray-600">No hay canchas habilitadas para este deporte.</p>}
            {canchas.map((c) => (
              <button key={c.idCancha} aria-pressed={c.idCancha === idCancha} onClick={() => { setIdCancha(c.idCancha); setInicio(""); }}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${c.idCancha === idCancha ? "border-emerald-700 bg-emerald-50 ring-1 ring-emerald-700" : "border-gray-200 hover:border-gray-400"}`}>
                <span><strong className="block font-semibold">{c.nombre}</strong><span className="text-gray-600">{bd.superficies.find((s) => s.idSuperficie === c.idSuperficie)?.nombre} · {c.techada ? "Techada" : "Al aire libre"}</span></span>
                <span className="whitespace-nowrap font-semibold">{formatMoneda(c.precioHora)}/h</span>
              </button>
            ))}
          </div>
          {cancha && <>
            <Campo etiqueta="Fecha"><input type="date" className="campo" min={hoyISO()} value={fecha} onChange={(e) => { setFecha(e.target.value); setInicio(""); }} /></Campo>
            <SelectorHorario idCancha={idCancha} fecha={fecha} inicio={inicio} duracion={duracion} onInicio={elegirInicio} onDuracion={setDuracion} />
          </>}
        </div>
      )}

      {paso === "Extras" && (
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">Servicios adicionales (opcional)</p>
            <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200">
              {!servicios.length && <li className="p-3 text-sm text-gray-600">No hay servicios para este deporte.</li>}
              {servicios.map((s) => {
                const n = cantidades[s.idServicio] ?? 0;
                const poner = (v: number) => setCantidades({ ...cantidades, [s.idServicio]: v });
                return (
                  <li key={s.idServicio} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                    <span><strong className="block font-medium">{s.nombre}</strong><span className="text-gray-600">{formatMoneda(s.precio)} c/u</span></span>
                    <span className="flex items-center gap-2">
                      <button className="btn-secundario !p-2" aria-label={`Quitar ${s.nombre}`} disabled={!n} onClick={() => poner(n - 1)}><Minus className="h-4 w-4" /></button>
                      <span className="w-5 text-center font-semibold tabular-nums">{n}</span>
                      <button className="btn-secundario !p-2" aria-label={`Agregar ${s.nombre}`} disabled={n >= 20} onClick={() => poner(n + 1)}><Plus className="h-4 w-4" /></button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <Campo etiqueta="Código de descuento (opcional)">
            <div className="flex gap-2">
              <input className="campo uppercase" value={codigo} placeholder="BIENVENIDA10" onChange={(e) => { setCodigo(e.target.value); setPromo(null); }} />
              <button className="btn-secundario" disabled={!codigo.trim()} onClick={aplicarCodigo}><Tag className="h-4 w-4" /> Aplicar</button>
            </div>
          </Campo>
          {promo && <p className="text-sm font-medium text-emerald-800">Descuento de {promo.porcentaje} % aplicado.</p>}
        </div>
      )}

      {paso === "Pago" && cancha && (
        <div className="space-y-5">
          <div className="rounded-xl bg-gray-50 p-4 ring-1 ring-gray-200">
            <p className="font-semibold">{cancha.nombre}</p>
            <p className="mb-3 text-sm text-gray-600">{formatFecha(fecha)}, de {inicio} a {fin} · {esNuevo ? nuevo.nombre : clientes.find((c) => c.idCliente === idCliente)?.nombre}</p>
            <Desglose r={calculo} ivaPct={bd.complejo.ivaPct} />
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-gray-700">Método de pago</legend>
            <div className="grid grid-cols-3 gap-2">
              {metodosPago.map((m) => <button key={m} aria-pressed={m === metodo} onClick={() => setMetodo(m)} className={`rounded-xl border py-2.5 text-sm font-medium transition ${m === metodo ? "border-emerald-700 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-700" : "border-gray-300 hover:border-gray-400"}`}>{m}</button>)}
            </div>
            <p className="mt-2 text-sm text-gray-600">{avisoMetodo[metodo]}</p>
          </fieldset>
          {!idClienteFijo && metodo !== "Tarjeta" && <Casilla etiqueta="Ya recibí el pago: confirmar y emitir comprobante" marcada={pagoRecibido} onChange={setPagoRecibido} />}
        </div>
      )}
    </Modal>
  );
}

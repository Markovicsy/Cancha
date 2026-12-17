import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Inbox, Trophy, X } from "lucide-react";
import type { EstadoCancha, EstadoPago, EstadoReserva } from "@/types";

const tonos = {
  verde: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  ambar: "bg-amber-50 text-amber-800 ring-amber-200",
  rojo: "bg-rose-50 text-rose-700 ring-rose-200",
  azul: "bg-sky-50 text-sky-800 ring-sky-200",
  gris: "bg-gray-100 text-gray-600 ring-gray-200",
};
export type Tono = keyof typeof tonos;

const tonoEstado: Record<EstadoReserva | EstadoPago | EstadoCancha, Tono> = {
  Pendiente: "ambar", Confirmada: "verde", Finalizada: "azul", Cancelada: "rojo",
  Confirmado: "verde", Rechazado: "rojo", Anulado: "gris",
  Activa: "verde", Mantenimiento: "ambar", Inactiva: "gris",
};

export function Etiqueta({ tono, children }: { tono: Tono; children: ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${tonos[tono]}`}>{children}</span>;
}
export function Estado({ valor }: { valor: EstadoReserva | EstadoPago | EstadoCancha }) {
  return <Etiqueta tono={tonoEstado[valor]}>{valor}</Etiqueta>;
}

export function Modal({ titulo, subtitulo, onClose, children, pie, ancho = "max-w-md" }: {
  titulo: string; subtitulo?: string; onClose: () => void; children: ReactNode; pie?: ReactNode; ancho?: string;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const cerrar = useRef(onClose);
  cerrar.current = onClose;
  const id = useId();
  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    caja.current?.focus();
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => {
      const modales = document.querySelectorAll(".modal-caja");
      if (modales[modales.length - 1] !== caja.current) return;
      if (e.key === "Escape") cerrar.current();
      if (e.key !== "Tab") return;
      const focos = caja.current!.querySelectorAll<HTMLElement>("button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea,a[href]");
      const primero = focos[0], ultimo = focos[focos.length - 1];
      if (e.shiftKey && (document.activeElement === primero || document.activeElement === caja.current)) { e.preventDefault(); ultimo?.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero?.focus(); }
    };
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("keydown", tecla);
      if (!document.querySelector(".modal-caja")) document.body.style.overflow = "";
      previo?.focus?.();
    };
  }, []);
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-gray-900/50" onClick={onClose} />
      <div ref={caja} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}
        className={`modal-caja relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl !outline-none !ring-0 sm:rounded-2xl ${ancho}`}>
        <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-5 py-4">
          <div>
            <h2 id={id} className="text-base font-semibold sm:text-lg">{titulo}</h2>
            {subtitulo && <p className="text-sm text-gray-500">{subtitulo}</p>}
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="rounded-lg p-1.5 text-gray-500 transition hover:bg-gray-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {pie && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 px-5 py-4">{pie}</div>}
      </div>
    </div>
  );
}

export function Confirmar({ titulo, texto, accion, onClose, onConfirmar }: {
  titulo: string; texto: string; accion: string; onClose: () => void; onConfirmar: () => void;
}) {
  return (
    <Modal titulo={titulo} onClose={onClose} pie={<>
      <button className="btn-secundario" onClick={onClose}>Volver</button>
      <button className="btn-peligro" onClick={() => { onConfirmar(); onClose(); }}>{accion}</button>
    </>}>
      <p className="text-sm text-gray-600">{texto}</p>
    </Modal>
  );
}

export function Campo({ etiqueta, children, ayuda, className = "" }: { etiqueta: string; children: ReactNode; ayuda?: string; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-gray-700">{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-1 block text-xs text-gray-500">{ayuda}</span>}
    </label>
  );
}

export function Casilla({ etiqueta, marcada, onChange }: { etiqueta: string; marcada: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
      <input type="checkbox" checked={marcada} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-emerald-700" /> {etiqueta}
    </label>
  );
}

export function Encabezado({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">{titulo}</h1>
        {texto && <p className="mt-0.5 text-sm text-gray-600">{texto}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Vacio({ texto, children }: { texto: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-5 py-12 text-center text-sm text-gray-500">
      <Inbox className="h-8 w-8 text-gray-300" /> {texto} {children}
    </div>
  );
}

export function BotonIcono({ titulo, tono = "gris", onClick, children }: { titulo: string; tono?: Tono; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} title={titulo} aria-label={titulo}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 transition hover:brightness-95 ${tonos[tono]}`}>{children}</button>
  );
}

/** Tabla con paginación. Cada fila es un arreglo de celdas. */
export function Tabla({ columnas, filas, vacio, porPagina = 10 }: {
  columnas: { titulo: string; derecha?: boolean }[]; filas: { id: number | string; celdas: ReactNode[] }[]; vacio: ReactNode; porPagina?: number;
}) {
  const [pagina, setPagina] = useState(0);
  const total = Math.max(1, Math.ceil(filas.length / porPagina));
  const p = Math.min(pagina, total - 1);
  if (!filas.length) return <>{vacio}</>;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              {columnas.map((c) => <th key={c.titulo} className={`whitespace-nowrap px-4 py-3 text-xs font-semibold text-gray-600 ${c.derecha ? "text-right" : ""}`}>{c.titulo}</th>)}
            </tr>
          </thead>
          <tbody>
            {filas.slice(p * porPagina, (p + 1) * porPagina).map((f) => (
              <tr key={f.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                {f.celdas.map((c, i) => <td key={i} className={`px-4 py-3 ${columnas[i]?.derecha ? "text-right tabular-nums" : ""}`}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {total > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-sm text-gray-600">
          <span>Página {p + 1} de {total}</span>
          <div className="flex gap-2">
            <button className="btn-secundario !p-2" aria-label="Página anterior" disabled={p === 0} onClick={() => setPagina(p - 1)}><ChevronLeft className="h-4 w-4" /></button>
            <button className="btn-secundario !p-2" aria-label="Página siguiente" disabled={p === total - 1} onClick={() => setPagina(p + 1)}><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </>
  );
}

/** Si la foto no carga, queda un fondo con ícono en vez de una imagen rota */
export function Foto({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const [fallo, setFallo] = useState("");
  if (!src || fallo === src)
    return <div role="img" aria-label={alt} className={`flex items-center justify-center bg-gradient-to-br from-emerald-700 to-teal-800 text-white/70 ${className}`}><Trophy className="h-8 w-8" /></div>;
  return <img src={src} alt={alt} loading="lazy" onError={() => setFallo(src)} className={`object-cover ${className}`} />;
}

/** Copia el último bloque .imprimible a una hoja aparte, imprime y la quita */
// eslint-disable-next-line react-refresh/only-export-components
export const imprimir = () => {
  const bloques = document.querySelectorAll(".imprimible");
  const bloque = bloques[bloques.length - 1];
  if (!bloque) return;
  const hoja = document.createElement("div");
  hoja.id = "impresion";
  hoja.append(bloque.cloneNode(true));
  document.body.append(hoja);
  document.body.classList.add("imprimiendo");
  const limpiar = () => {
    document.body.classList.remove("imprimiendo");
    hoja.remove();
  };
  window.addEventListener("afterprint", limpiar, { once: true });
  window.print();
};

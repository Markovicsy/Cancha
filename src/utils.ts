const guaranies = new Intl.NumberFormat("es-PY", { maximumFractionDigits: 0 });

/** Guaraníes, sin decimales: Gs. 120.000 */
export const formatMoneda = (monto: number): string => `Gs.\u00a0${guaranies.format(monto)}`;

const dos = (n: number) => String(n).padStart(2, "0");

/** Fecha local AAAA-MM-DD. toISOString() usa UTC y adelanta un día a la noche. */
export const aISO = (d: Date): string => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const hoyISO = (): string => aISO(new Date());
export const ahoraISO = (): string => {
  const d = new Date();
  return `${aISO(d)}T${dos(d.getHours())}:${dos(d.getMinutes())}`;
};

export const sumarDias = (iso: string, dias: number): string => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + dias);
  return aISO(d);
};

export const formatFecha = (iso: string): string =>
  new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("es-PY", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export const formatFechaHora = (iso: string): string => `${formatFecha(iso)}, ${iso.slice(11, 16)} h`;

export const aMinutos = (hora: string): number => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};
export const aHora = (min: number): string => `${dos(Math.floor(min / 60))}:${dos(min % 60)}`;
export const calcularHoras = (inicio: string, fin: string): number =>
  Math.max(0, (aMinutos(fin) - aMinutos(inicio)) / 60);

export const siguienteId = (ids: number[]): number => Math.max(0, ...ids) + 1;

export const codigoReserva = (id: number): string => `RES-${String(id).padStart(5, "0")}`;

/** Para buscar sin importar mayúsculas ni tildes */
export const normalizar = (t: string): string =>
  t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export const emailValido = (e: string): boolean => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

export const hashClave = async (clave: string): Promise<string> => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(clave));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

export const descargarCSV = (nombre: string, filas: (string | number)[][]) => {
  const celda = (v: string | number) => {
    const t = String(v);
    // Evita que Excel interprete como fórmula un texto cargado por un usuario
    const seguro = typeof v === "string" && /^[=+\-@]/.test(t) ? `'${t}` : t;
    return `"${seguro.replace(/"/g, '""')}"`;
  };
  const csv = "\uFEFF" + filas.map((f) => f.map(celda).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
};

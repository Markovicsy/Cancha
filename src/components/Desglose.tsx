import { horasTexto } from "@/data";
import { liquidar } from "@/logica";
import { useStore } from "@/store";
import type { Reserva } from "@/types";
import { formatMoneda } from "@/utils";

/** Detalle de la liquidación: cancha, servicios, descuento, IVA y total */
export default function Desglose({ r, ivaPct }: { r: Pick<Reserva, "precioHora" | "horaInicio" | "horaFin" | "servicios" | "descuentoPct">; ivaPct: number }) {
  const { bd } = useStore();
  const l = liquidar(r, ivaPct);
  const fila = (texto: string, monto: number, clase = "text-gray-700") => (
    <div key={texto} className={`flex justify-between gap-4 ${clase}`}><dt>{texto}</dt><dd className="whitespace-nowrap tabular-nums">{monto < 0 ? `− ${formatMoneda(-monto)}` : formatMoneda(monto)}</dd></div>
  );
  return (
    <dl className="space-y-1.5 text-sm">
      {fila(`Cancha: ${horasTexto(r.horaInicio, r.horaFin)} × ${formatMoneda(r.precioHora)}`, l.cancha)}
      {r.servicios.map((s) => fila(`${bd.servicios.find((x) => x.idServicio === s.idServicio)?.nombre ?? "Servicio"} × ${s.cantidad}`, s.cantidad * s.precioUnitario))}
      {l.descuento > 0 && fila(`Descuento ${r.descuentoPct} %`, -l.descuento, "text-emerald-800")}
      <div className="flex justify-between border-t border-gray-300 pt-2 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{formatMoneda(l.total)}</dd></div>
      {fila(`Incluye IVA ${String(ivaPct).replace(".", ",")} %`, l.iva, "text-xs text-gray-500")}
    </dl>
  );
}

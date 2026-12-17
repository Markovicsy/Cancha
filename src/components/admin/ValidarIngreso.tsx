import { useState } from "react";
import { LogIn, QrCode } from "lucide-react";
import { detalleReserva } from "@/logica";
import { useStore } from "@/store";
import { codigoReserva, formatFecha, formatMoneda, hoyISO } from "@/utils";
import { Encabezado, Estado } from "@/components/ui";

export default function ValidarIngreso() {
  const { bd, acciones } = useStore();
  const [texto, setTexto] = useState("");
  const [id, setId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const r = bd.reservas.find((x) => x.idReserva === id);
  const x = r && detalleReserva(bd, r);

  const buscar = (e: React.FormEvent) => {
    e.preventDefault();
    // Sirve el código a mano, el número solo o todo el texto que entrega un lector de QR
    const n = texto.match(/RES-0*(\d+)/i)?.[1] ?? texto.trim().match(/^\d+$/)?.[0];
    const hallada = bd.reservas.find((y) => y.idReserva === Number(n));
    setId(hallada?.idReserva ?? null);
    setError(hallada ? "" : "No encontramos una reserva con ese código.");
  };
  const problema = !r ? "" : r.estado === "Pendiente" ? "El pago todavía no está acreditado." : r.estado === "Finalizada" ? "El ingreso ya fue registrado." : r.estado === "Cancelada" ? "La reserva está cancelada." : r.fecha > hoyISO() ? "La reserva es para otro día." : "";

  return (
    <>
      <Encabezado titulo="Validar ingreso" texto="Pegá lo que devuelve el lector de QR o escribí el número de reserva" />
      <form onSubmit={buscar} className="tarjeta flex max-w-2xl flex-col gap-3 p-5 sm:flex-row">
        <input autoFocus aria-label="Código de reserva" className="campo" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="RES-00009" />
        <button className="btn-primario" disabled={!texto.trim()}><QrCode className="h-4 w-4" /> Validar</button>
      </form>
      {error && <p role="alert" className="mt-4 max-w-2xl rounded-xl bg-rose-50 p-4 text-sm text-rose-700 ring-1 ring-rose-200">{error}</p>}
      {x && r && (
        <section className="tarjeta mt-4 max-w-2xl p-5 text-sm">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold">{codigoReserva(r.idReserva)}</h2><Estado valor={r.estado} /></div>
          <p className="mt-2 text-base font-medium">{x.cliente?.nombre}</p>
          <p className="text-gray-600">{x.cancha?.nombre}, {formatFecha(r.fecha)}, {r.horaInicio} a {r.horaFin}</p>
          <p className="text-gray-600">{formatMoneda(x.total)} · {x.pago?.metodo} · {x.comprobante?.numero ?? "sin comprobante"}</p>
          {problema ? <p className="mt-4 rounded-xl bg-amber-50 p-3 font-medium text-amber-900 ring-1 ring-amber-200">{problema}</p>
            : <button className="btn-primario mt-4" onClick={() => acciones.registrarIngreso(r.idReserva)}><LogIn className="h-4 w-4" /> Registrar ingreso</button>}
        </section>
      )}
    </>
  );
}

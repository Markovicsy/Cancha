import { useState } from "react";
import { Plus } from "lucide-react";
import { useStore } from "@/store";
import { Encabezado } from "@/components/ui";
import DetalleReserva from "@/components/DetalleReserva";
import FormularioReserva from "@/components/FormularioReserva";
import ListaReservas from "@/components/ListaReservas";

export default function Reservas() {
  const { bd } = useStore();
  const [nueva, setNueva] = useState(false);
  const [ver, setVer] = useState<number | null>(null);
  return (
    <>
      <Encabezado titulo="Reservas" texto="Abrí una reserva para confirmar el pago, reprogramarla o cancelarla"><button className="btn-primario" onClick={() => setNueva(true)}><Plus className="h-4 w-4" /> Nueva reserva</button></Encabezado>
      <ListaReservas admin reservas={bd.reservas} />
      {nueva && <FormularioReserva onClose={() => setNueva(false)} onCreada={(id) => { setNueva(false); setVer(id); }} />}
      {ver !== null && <DetalleReserva idReserva={ver} onClose={() => setVer(null)} />}
    </>
  );
}

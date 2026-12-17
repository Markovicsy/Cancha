import { Plus } from "lucide-react";
import { useStore } from "@/store";
import { hoyISO } from "@/utils";
import { Encabezado } from "@/components/ui";
import ListaReservas from "@/components/ListaReservas";

export default function MisReservas() {
  const { bd, usuario } = useStore();
  const idCliente = bd.clientes.find((c) => c.idUsuario === usuario?.idUsuario)?.idCliente;
  const mias = bd.reservas.filter((r) => r.idCliente === idCliente);
  const proximas = mias.filter((r) => r.fecha >= hoyISO() && (r.estado === "Pendiente" || r.estado === "Confirmada")).length;
  return (
    <>
      <Encabezado titulo="Mis reservas" texto={proximas ? `Tenés ${proximas} ${proximas === 1 ? "turno próximo" : "turnos próximos"}` : "No tenés turnos próximos"}>
        <a href="#/reservar" className="btn-primario"><Plus className="h-4 w-4" /> Nueva reserva</a>
      </Encabezado>
      <ListaReservas reservas={mias} />
    </>
  );
}

import { useEffect, useState } from "react";
import {
  Activity, AlertTriangle, BadgePercent, CalendarDays, CalendarRange, CheckCircle2, LayoutDashboard, LogOut,
  Package, QrCode, Receipt, Search, Settings, Trophy, UserRound, Users, Dumbbell, Wallet,
} from "lucide-react";
import AuthScreen from "@/components/AuthScreen";
import Panel from "@/components/admin/Panel";
import Agenda from "@/components/admin/Agenda";
import Reservas from "@/components/admin/Reservas";
import ValidarIngreso from "@/components/admin/ValidarIngreso";
import Liquidacion from "@/components/admin/Liquidacion";
import { Canchas, Clientes, Deportes, Promociones, Servicios } from "@/components/admin/Tablas";
import Configuracion from "@/components/admin/Configuracion";
import Reservar from "@/components/cliente/Reservar";
import MisReservas from "@/components/cliente/MisReservas";
import MisPagos from "@/components/cliente/MisPagos";
import Perfil from "@/components/cliente/Perfil";
import { useStore } from "@/store";

type Seccion = { ruta: string; nombre: string; icono: typeof Activity; pantalla: () => JSX.Element | null };

const seccionesAdmin: Seccion[] = [
  { ruta: "panel", nombre: "Panel", icono: LayoutDashboard, pantalla: Panel },
  { ruta: "agenda", nombre: "Agenda", icono: CalendarDays, pantalla: Agenda },
  { ruta: "reservas", nombre: "Reservas", icono: CalendarRange, pantalla: Reservas },
  { ruta: "ingreso", nombre: "Validar ingreso", icono: QrCode, pantalla: ValidarIngreso },
  { ruta: "liquidacion", nombre: "Pagos y liquidación", icono: Wallet, pantalla: Liquidacion },
  { ruta: "canchas", nombre: "Canchas", icono: Trophy, pantalla: Canchas },
  { ruta: "deportes", nombre: "Deportes", icono: Dumbbell, pantalla: Deportes },
  { ruta: "servicios", nombre: "Servicios", icono: Package, pantalla: Servicios },
  { ruta: "promociones", nombre: "Promociones", icono: BadgePercent, pantalla: Promociones },
  { ruta: "clientes", nombre: "Clientes", icono: Users, pantalla: Clientes },
  { ruta: "configuracion", nombre: "Configuración", icono: Settings, pantalla: Configuracion },
];
const seccionesCliente: Seccion[] = [
  { ruta: "reservar", nombre: "Reservar", icono: Search, pantalla: Reservar },
  { ruta: "mis-reservas", nombre: "Mis reservas", icono: CalendarRange, pantalla: MisReservas },
  { ruta: "mis-pagos", nombre: "Mis pagos", icono: Receipt, pantalla: MisPagos },
  { ruta: "perfil", nombre: "Mi perfil", icono: UserRound, pantalla: Perfil },
];

const leerRuta = () => window.location.hash.replace(/^#\/?/, "");

export default function App() {
  const { bd, usuario, avisos, acciones } = useStore();
  const [ruta, setRuta] = useState(leerRuta);
  useEffect(() => {
    const cambio = () => { setRuta(leerRuta()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", cambio);
    return () => window.removeEventListener("hashchange", cambio);
  }, []);

  const esAdmin = usuario?.rol === "admin";
  const secciones = esAdmin ? seccionesAdmin : seccionesCliente;
  // Una ruta que no existe o es de otro rol lleva siempre a la primera pantalla del rol actual
  const actual = secciones.find((s) => s.ruta === ruta) ?? secciones[0];
  const Pantalla = actual.pantalla;

  const enlace = (s: Seccion, vertical: boolean) => {
    const activa = s === actual;
    return (
      <a key={s.ruta} href={`#/${s.ruta}`} aria-current={activa ? "page" : undefined}
        className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${vertical ? "w-full" : ""} ${activa ? "bg-emerald-700 text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`}>
        <s.icono className="h-4 w-4" /> {s.nombre}
      </a>
    );
  };

  return (
    <>
      {!usuario ? <AuthScreen /> : (
        <div className="min-h-screen">
          <header className="sticky top-0 z-30 border-b border-gray-200 bg-white">
            <div className={`mx-auto flex items-center justify-between gap-4 px-4 py-3 sm:px-6 ${esAdmin ? "" : "max-w-6xl"}`}>
              <a href={`#/${secciones[0].ruta}`} className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white"><Activity className="h-5 w-5" /></span>
                <span className="text-lg font-bold">{bd.complejo.nombre}</span>
                {esAdmin && <span className="hidden rounded-md bg-gray-900 px-2 py-0.5 text-xs font-medium text-white sm:inline">Administración</span>}
              </a>
              {!esAdmin && <nav aria-label="Secciones" className="hidden gap-1 md:flex">{secciones.map((s) => enlace(s, false))}</nav>}
              <div className="flex items-center gap-3">
                <span className="hidden text-sm text-gray-600 sm:inline">{usuario.nombre}</span>
                <button onClick={() => { acciones.salir(); window.location.hash = ""; }} className="btn-secundario !px-3 !py-2"><LogOut className="h-4 w-4" /><span className="hidden sm:inline">Salir</span><span className="sr-only sm:hidden">Salir</span></button>
              </div>
            </div>
            <nav aria-label="Secciones" className={`flex gap-1 overflow-x-auto px-4 pb-2 ${esAdmin ? "lg:hidden" : "md:hidden"}`}>{secciones.map((s) => enlace(s, false))}</nav>
          </header>
          <div className={esAdmin ? "flex" : ""}>
            {esAdmin && (
              <aside className="sticky top-[61px] hidden h-[calc(100vh-61px)] w-60 shrink-0 border-r border-gray-200 bg-white p-3 lg:block">
                <nav aria-label="Secciones" className="space-y-1">{secciones.map((s) => enlace(s, true))}</nav>
              </aside>
            )}
            <main className={`mx-auto w-full min-w-0 px-4 py-6 sm:px-6 ${esAdmin ? "max-w-7xl" : "max-w-6xl"}`}><Pantalla /></main>
          </div>
        </div>
      )}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
        {avisos.map((a) => (
          <div key={a.id} className="flex max-w-lg items-center gap-2.5 rounded-xl bg-gray-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
            {a.ok ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" /> : <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />} {a.texto}
          </div>
        ))}
      </div>
    </>
  );
}

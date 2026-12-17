import { useState } from "react";
import { Activity, AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, Phone, Shield, User, UserRound } from "lucide-react";
import { CUENTAS_DEMO } from "@/data";
import { useStore } from "@/store";
import type { Rol } from "@/types";

const FONDO = "https://images.pexels.com/photos/28827841/pexels-photo-28827841.jpeg?auto=compress&cs=tinysrgb&w=1920";

export default function AuthScreen() {
  const { bd, acciones } = useStore();
  const [rol, setRol] = useState<Rol>("cliente");
  const [modo, setModo] = useState<"login" | "registro">("login");
  const [f, setF] = useState({ nombre: "", telefono: "", email: "", clave: "" });
  const [verClave, setVerClave] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const registro = rol === "cliente" && modo === "registro";
  const poner = (c: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [c]: v }));

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const usuario = bd.usuarios.find((u) => u.email.toLowerCase() === f.email.trim().toLowerCase());
    if (!registro && usuario && usuario.rol !== rol) {
      setError(rol === "admin" ? "Esa cuenta no es de administrador." : "Esa cuenta es de administrador. Cambiá de pestaña para ingresar.");
      return;
    }
    setCargando(true);
    const r = registro
      ? await acciones.registrar({ nombre: f.nombre, email: f.email, telefono: f.telefono, documento: "" }, f.clave)
      : await acciones.ingresar(f.email, f.clave);
    setCargando(false);
    if (!r.ok) setError(r.mensaje);
  };

  const pestana = (activa: boolean) =>
    `flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${activa ? "bg-white text-gray-900 shadow" : "text-white/80 hover:text-white"}`;

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-emerald-950 bg-cover bg-center px-4 py-8" style={{ backgroundImage: `url(${FONDO})` }}>
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/85 via-gray-900/75 to-black/80" />
      <main className="relative w-full max-w-md">
        <div className="mb-6 text-center text-white">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/30"><Activity className="h-7 w-7" /></div>
          <h1 className="text-3xl font-bold tracking-tight">{bd.complejo.nombre}</h1>
          <p className="mt-1 text-sm text-white/80">Reservá tu cancha y seguí tus pagos</p>
        </div>

        <div className="rounded-3xl border border-white/20 bg-gray-900/60 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
          <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-black/30 p-1">
            <button type="button" aria-pressed={rol === "cliente"} className={pestana(rol === "cliente")} onClick={() => { setRol("cliente"); setError(""); }}><UserRound className="h-4 w-4" /> Cliente</button>
            <button type="button" aria-pressed={rol === "admin"} className={pestana(rol === "admin")} onClick={() => { setRol("admin"); setError(""); }}><Shield className="h-4 w-4" /> Administrador</button>
          </div>

          <h2 className="text-lg font-bold text-white">{rol === "admin" ? "Acceso de administración" : registro ? "Crear cuenta" : "Iniciar sesión"}</h2>

          {error && <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-rose-950/70 px-3.5 py-3 text-sm text-rose-100 ring-1 ring-rose-400/40"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}

          <form onSubmit={enviar} className="mt-4 space-y-3.5">
            {registro && <>
              <Entrada icono={User} etiqueta="Nombre y apellido" valor={f.nombre} onChange={poner("nombre")} autoComplete="name" />
              <Entrada icono={Phone} etiqueta="Teléfono" tipo="tel" valor={f.telefono} onChange={poner("telefono")} autoComplete="tel" />
            </>}
            <Entrada icono={Mail} etiqueta="Email" tipo="email" valor={f.email} onChange={poner("email")} autoComplete="username" />
            <div className="relative">
              <Entrada icono={Lock} etiqueta={registro ? "Contraseña (8 caracteres o más)" : "Contraseña"} tipo={verClave ? "text" : "password"} valor={f.clave} onChange={poner("clave")} autoComplete={registro ? "new-password" : "current-password"} />
              <button type="button" onClick={() => setVerClave(!verClave)} aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-white/70 hover:text-white">
                {verClave ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <button type="submit" disabled={cargando} className="btn w-full bg-emerald-500 !py-3 text-emerald-950 hover:bg-emerald-400">
              {cargando ? "Ingresando…" : registro ? "Crear cuenta" : "Ingresar"} <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {rol === "cliente" && (
            <button type="button" onClick={() => { setModo(registro ? "login" : "registro"); setError(""); }} className="mt-4 w-full text-center text-sm text-white/80 underline-offset-4 hover:text-white hover:underline">
              {registro ? "Ya tengo cuenta" : "Soy nuevo, quiero registrarme"}
            </button>
          )}
          {!registro && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-white/10 px-3.5 py-3 text-xs text-white/85">
              <span>Cuenta de prueba<br /><span className="font-mono">{CUENTAS_DEMO[rol].email}</span></span>
              <button type="button" onClick={() => setF((x) => ({ ...x, ...CUENTAS_DEMO[rol] }))} className="shrink-0 rounded-lg bg-white/15 px-3 py-2 font-semibold hover:bg-white/25">Completar</button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function Entrada({ icono: Icono, etiqueta, tipo = "text", valor, onChange, autoComplete }: {
  icono: typeof Mail; etiqueta: string; tipo?: string; valor: string; onChange: (v: string) => void; autoComplete: string;
}) {
  return (
    <div className="relative">
      <Icono className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60" />
      <input type={tipo} required aria-label={etiqueta} placeholder={etiqueta} value={valor} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-2xl border border-white/25 bg-white/10 py-3 pl-11 pr-11 text-sm text-white placeholder-white/60 transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/40" />
    </div>
  );
}

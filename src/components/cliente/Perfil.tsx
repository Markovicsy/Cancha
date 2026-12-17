import { useState } from "react";
import { clientesVista } from "@/logica";
import { useStore } from "@/store";
import { Campo, Encabezado } from "@/components/ui";

export default function Perfil() {
  const { bd, usuario, acciones } = useStore();
  const yo = clientesVista(bd).find((c) => c.idUsuario === usuario?.idUsuario);
  const [d, setD] = useState({ nombre: yo?.nombre ?? "", email: yo?.email ?? "", telefono: yo?.telefono ?? "", documento: yo?.documento ?? "" });
  const [c, setC] = useState({ vieja: "", nueva: "", repetida: "" });
  if (!yo) return null;
  return (
    <>
      <Encabezado titulo="Mi perfil" texto="Estos datos aparecen en tus comprobantes" />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <form className="tarjeta space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); acciones.guardarCliente(d, yo.idCliente); }}>
          <h2 className="font-semibold">Datos personales</h2>
          <Campo etiqueta="Nombre y apellido"><input required className="campo" value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} /></Campo>
          <Campo etiqueta="Email"><input required type="email" className="campo" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} /></Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Teléfono"><input required type="tel" className="campo" value={d.telefono} onChange={(e) => setD({ ...d, telefono: e.target.value })} /></Campo>
            <Campo etiqueta="CI o RUC"><input className="campo" value={d.documento} onChange={(e) => setD({ ...d, documento: e.target.value })} /></Campo>
          </div>
          <button className="btn-primario">Guardar datos</button>
        </form>
        <form className="tarjeta space-y-4 p-5" onSubmit={async (e) => {
          e.preventDefault();
          if (c.nueva !== c.repetida) { acciones.avisar({ ok: false, mensaje: "Las contraseñas nuevas no coinciden." }); return; }
          if ((await acciones.cambiarClave(c.vieja, c.nueva)).ok) setC({ vieja: "", nueva: "", repetida: "" });
        }}>
          <h2 className="font-semibold">Contraseña</h2>
          <Campo etiqueta="Contraseña actual"><input required type="password" autoComplete="current-password" className="campo" value={c.vieja} onChange={(e) => setC({ ...c, vieja: e.target.value })} /></Campo>
          <Campo etiqueta="Contraseña nueva" ayuda="8 caracteres o más"><input required type="password" autoComplete="new-password" className="campo" value={c.nueva} onChange={(e) => setC({ ...c, nueva: e.target.value })} /></Campo>
          <Campo etiqueta="Repetir contraseña nueva"><input required type="password" autoComplete="new-password" className="campo" value={c.repetida} onChange={(e) => setC({ ...c, repetida: e.target.value })} /></Campo>
          <button className="btn-primario">Cambiar contraseña</button>
        </form>
      </div>
    </>
  );
}

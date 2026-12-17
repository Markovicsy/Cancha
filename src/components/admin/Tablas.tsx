import { useState } from "react";
import type { ReactNode } from "react";
import { Pencil, Plus, Trash2, UserCheck, UserX } from "lucide-react";
import { clientesVista } from "@/logica";
import { useStore } from "@/store";
import type { Cancha, ClienteVista, DatosCliente, Deporte, EstadoCancha, Promocion, Resultado, Servicio } from "@/types";
import { formatFecha, formatMoneda, hoyISO, normalizar, sumarDias } from "@/utils";
import { BotonIcono, Campo, Casilla, Confirmar, Encabezado, Estado, Etiqueta, Foto, Modal, Tabla, Vacio } from "@/components/ui";

interface Fila { id: number; nombre: string; texto: string; estado?: string; celdas: ReactNode[]; extra?: ReactNode }

/** Estructura común de los módulos: búsqueda, filtro por estado, alta, edición y baja con confirmación */
function Crud({ titulo, texto, nuevo, columnas, filas, estados, editar, eliminar }: {
  titulo: string; texto: string; nuevo: string; columnas: { titulo: string; derecha?: boolean }[]; filas: Fila[]; estados?: string[];
  editar: (id: number | undefined, cerrar: () => void) => ReactNode; eliminar: (id: number) => Resultado;
}) {
  const [busca, setBusca] = useState("");
  const [estado, setEstado] = useState("");
  const [form, setForm] = useState<{ id?: number } | null>(null);
  const [borrar, setBorrar] = useState<Fila | null>(null);
  const visibles = filas.filter((f) => normalizar(`${f.nombre} ${f.texto}`).includes(normalizar(busca)) && (!estado || f.estado === estado));
  return (
    <>
      <Encabezado titulo={titulo} texto={texto}><button className="btn-primario" onClick={() => setForm({})}><Plus className="h-4 w-4" /> {nuevo}</button></Encabezado>
      <section className="tarjeta overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 p-4">
          <input className="campo sm:!w-72" aria-label="Buscar" placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          {estados && <select className="campo sm:!w-48" aria-label="Filtrar por estado" value={estado} onChange={(e) => setEstado(e.target.value)}><option value="">Todos los estados</option>{estados.map((e) => <option key={e}>{e}</option>)}</select>}
          <span className="text-sm text-gray-600" aria-live="polite">{visibles.length} de {filas.length}</span>
        </div>
        <Tabla columnas={[...columnas, { titulo: "", derecha: true }]} vacio={<Vacio texto={filas.length ? "Nada coincide con la búsqueda." : "Todavía no hay registros."} />}
          filas={visibles.map((f) => ({ id: f.id, celdas: [...f.celdas, (
            <span className="flex justify-end gap-1.5">{f.extra}
              <BotonIcono titulo={`Editar ${f.nombre}`} tono="azul" onClick={() => setForm({ id: f.id })}><Pencil className="h-4 w-4" /></BotonIcono>
              <BotonIcono titulo={`Eliminar ${f.nombre}`} tono="rojo" onClick={() => setBorrar(f)}><Trash2 className="h-4 w-4" /></BotonIcono>
            </span>
          )] }))} />
      </section>
      {form && editar(form.id, () => setForm(null))}
      {borrar && <Confirmar titulo={`Eliminar ${borrar.nombre}`} texto="Esta acción no se puede deshacer." accion="Eliminar" onClose={() => setBorrar(null)} onConfirmar={() => eliminar(borrar.id)} />}
    </>
  );
}

function Formulario({ titulo, onClose, onGuardar, children }: { titulo: string; onClose: () => void; onGuardar: () => Resultado; children: ReactNode }) {
  return (
    <Modal titulo={titulo} onClose={onClose} pie={<><button className="btn-secundario" onClick={onClose}>Cancelar</button><button form="formulario" className="btn-primario">Guardar</button></>}>
      <form id="formulario" noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (onGuardar().ok) onClose(); }}>{children}</form>
    </Modal>
  );
}

const estadosCancha: EstadoCancha[] = ["Activa", "Mantenimiento", "Inactiva"];

export function Canchas() {
  const { bd, acciones } = useStore();
  const deporte = (id: number) => bd.deportes.find((d) => d.idDeporte === id)?.nombre ?? "—";
  const superficie = (id: number) => bd.superficies.find((s) => s.idSuperficie === id)?.nombre ?? "—";
  return <Crud titulo="Canchas" texto="Solo las canchas activas se pueden reservar" nuevo="Agregar cancha" estados={estadosCancha}
    columnas={[{ titulo: "Cancha" }, { titulo: "Deporte" }, { titulo: "Superficie" }, { titulo: "Capacidad", derecha: true }, { titulo: "Precio/hora", derecha: true }, { titulo: "Estado" }]}
    filas={bd.canchas.map((c) => ({ id: c.idCancha, nombre: c.nombre, texto: `${deporte(c.idDeporte)} ${superficie(c.idSuperficie)}`, estado: c.estado, celdas: [
      <strong className="font-medium">{c.nombre}</strong>, deporte(c.idDeporte), <>{superficie(c.idSuperficie)}<span className="block text-xs text-gray-500">{c.techada ? "Techada" : "Al aire libre"}</span></>, c.capacidad, <strong>{formatMoneda(c.precioHora)}</strong>, <Estado valor={c.estado} />] }))}
    eliminar={acciones.eliminarCancha} editar={(id, cerrar) => <FormCancha cancha={bd.canchas.find((c) => c.idCancha === id)} onClose={cerrar} />} />;
}
function FormCancha({ cancha, onClose }: { cancha?: Cancha; onClose: () => void }) {
  const { bd, acciones } = useStore();
  const [d, setD] = useState({ nombre: cancha?.nombre ?? "", idDeporte: cancha?.idDeporte ?? bd.deportes[0]?.idDeporte ?? 0, idSuperficie: cancha?.idSuperficie ?? bd.superficies[0].idSuperficie, precioHora: String(cancha?.precioHora ?? ""), capacidad: String(cancha?.capacidad ?? 10), techada: cancha?.techada ?? false, estado: cancha?.estado ?? ("Activa" as EstadoCancha) });
  return (
    <Formulario titulo={cancha ? "Editar cancha" : "Agregar cancha"} onClose={onClose} onGuardar={() => acciones.guardarCancha({ ...d, precioHora: Number(d.precioHora), capacidad: Number(d.capacidad) }, cancha?.idCancha)}>
      <Campo etiqueta="Nombre"><input className="campo" maxLength={80} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} /></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Deporte"><select className="campo" value={d.idDeporte} onChange={(e) => setD({ ...d, idDeporte: Number(e.target.value) })}>{bd.deportes.map((x) => <option key={x.idDeporte} value={x.idDeporte}>{x.nombre}</option>)}</select></Campo>
        <Campo etiqueta="Superficie"><select className="campo" value={d.idSuperficie} onChange={(e) => setD({ ...d, idSuperficie: Number(e.target.value) })}>{bd.superficies.map((x) => <option key={x.idSuperficie} value={x.idSuperficie}>{x.nombre}</option>)}</select></Campo>
        <Campo etiqueta="Precio por hora (Gs.)"><input type="number" min={1} className="campo" value={d.precioHora} onChange={(e) => setD({ ...d, precioHora: e.target.value })} /></Campo>
        <Campo etiqueta="Capacidad"><input type="number" min={1} className="campo" value={d.capacidad} onChange={(e) => setD({ ...d, capacidad: e.target.value })} /></Campo>
      </div>
      <Campo etiqueta="Estado"><select className="campo" value={d.estado} onChange={(e) => setD({ ...d, estado: e.target.value as EstadoCancha })}>{estadosCancha.map((x) => <option key={x}>{x}</option>)}</select></Campo>
      <Casilla etiqueta="Es techada" marcada={d.techada} onChange={(techada) => setD({ ...d, techada })} />
    </Formulario>
  );
}

export function Deportes() {
  const { bd, acciones } = useStore();
  return <Crud titulo="Deportes" texto="Agrupan las canchas y los servicios" nuevo="Agregar deporte" columnas={[{ titulo: "Deporte" }, { titulo: "Descripción" }, { titulo: "Canchas", derecha: true }]}
    filas={bd.deportes.map((d) => ({ id: d.idDeporte, nombre: d.nombre, texto: d.descripcion, celdas: [
      <span className="flex items-center gap-3"><Foto src={d.imagen} alt="" className="h-10 w-14 shrink-0 rounded-lg [&>svg]:h-4 [&>svg]:w-4" /><strong className="font-medium">{d.nombre}</strong></span>, d.descripcion || "—", bd.canchas.filter((c) => c.idDeporte === d.idDeporte).length] }))}
    eliminar={acciones.eliminarDeporte} editar={(id, cerrar) => <FormDeporte deporte={bd.deportes.find((d) => d.idDeporte === id)} onClose={cerrar} />} />;
}
function FormDeporte({ deporte, onClose }: { deporte?: Deporte; onClose: () => void }) {
  const { acciones } = useStore();
  const [d, setD] = useState({ nombre: deporte?.nombre ?? "", descripcion: deporte?.descripcion ?? "", imagen: deporte?.imagen ?? "" });
  return (
    <Formulario titulo={deporte ? "Editar deporte" : "Agregar deporte"} onClose={onClose} onGuardar={() => acciones.guardarDeporte(d, deporte?.idDeporte)}>
      <Campo etiqueta="Nombre"><input className="campo" maxLength={50} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} /></Campo>
      <Campo etiqueta="Descripción"><input className="campo" maxLength={150} value={d.descripcion} onChange={(e) => setD({ ...d, descripcion: e.target.value })} /></Campo>
      <Campo etiqueta="Dirección de la imagen (opcional)"><input type="url" className="campo" maxLength={255} placeholder="https://…" value={d.imagen} onChange={(e) => setD({ ...d, imagen: e.target.value.trim() })} /></Campo>
    </Formulario>
  );
}

export function Servicios() {
  const { bd, acciones } = useStore();
  const deportes = (s: Servicio) => bd.deportes.filter((d) => s.idDeportes.includes(d.idDeporte)).map((d) => d.nombre).join(", ");
  return <Crud titulo="Servicios" texto="Extras que se suman a una reserva" nuevo="Agregar servicio" estados={["Activo", "Inactivo"]} columnas={[{ titulo: "Servicio" }, { titulo: "Deportes" }, { titulo: "Precio", derecha: true }, { titulo: "Estado" }]}
    filas={bd.servicios.map((s) => ({ id: s.idServicio, nombre: s.nombre, texto: deportes(s), estado: s.activo ? "Activo" : "Inactivo", celdas: [<strong className="font-medium">{s.nombre}</strong>, deportes(s) || "—", <strong>{formatMoneda(s.precio)}</strong>, <Etiqueta tono={s.activo ? "verde" : "gris"}>{s.activo ? "Activo" : "Inactivo"}</Etiqueta>] }))}
    eliminar={acciones.eliminarServicio} editar={(id, cerrar) => <FormServicio servicio={bd.servicios.find((s) => s.idServicio === id)} onClose={cerrar} />} />;
}
function FormServicio({ servicio, onClose }: { servicio?: Servicio; onClose: () => void }) {
  const { bd, acciones } = useStore();
  const [d, setD] = useState({ nombre: servicio?.nombre ?? "", precio: String(servicio?.precio ?? ""), activo: servicio?.activo ?? true, idDeportes: servicio?.idDeportes ?? [] });
  return (
    <Formulario titulo={servicio ? "Editar servicio" : "Agregar servicio"} onClose={onClose} onGuardar={() => acciones.guardarServicio({ ...d, precio: Number(d.precio) }, servicio?.idServicio)}>
      <Campo etiqueta="Nombre"><input className="campo" maxLength={80} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} /></Campo>
      <Campo etiqueta="Precio por unidad (Gs.)"><input type="number" min={1} className="campo" value={d.precio} onChange={(e) => setD({ ...d, precio: e.target.value })} /></Campo>
      <fieldset><legend className="mb-2 text-sm font-medium text-gray-700">Disponible para</legend><div className="grid grid-cols-2 gap-2">
        {bd.deportes.map((x) => <Casilla key={x.idDeporte} etiqueta={x.nombre} marcada={d.idDeportes.includes(x.idDeporte)} onChange={(v) => setD({ ...d, idDeportes: v ? [...d.idDeportes, x.idDeporte] : d.idDeportes.filter((i) => i !== x.idDeporte) })} />)}
      </div></fieldset>
      <Casilla etiqueta="Activo: se ofrece al reservar" marcada={d.activo} onChange={(activo) => setD({ ...d, activo })} />
    </Formulario>
  );
}

export function Promociones() {
  const { bd, acciones } = useStore();
  const hoy = hoyISO();
  const estado = (p: Promocion) => (!p.activa ? "Inactiva" : p.hasta < hoy ? "Vencida" : p.desde > hoy ? "Programada" : "Vigente");
  return <Crud titulo="Promociones" texto="Códigos de descuento para usar al reservar" nuevo="Agregar promoción" estados={["Vigente", "Programada", "Vencida", "Inactiva"]} columnas={[{ titulo: "Código" }, { titulo: "Descuento", derecha: true }, { titulo: "Vigencia" }, { titulo: "Usos", derecha: true }, { titulo: "Estado" }]}
    filas={bd.promociones.map((p) => ({ id: p.idPromocion, nombre: p.codigo, texto: p.descripcion, estado: estado(p), celdas: [
      <><strong className="font-mono font-medium">{p.codigo}</strong><span className="block text-xs text-gray-500">{p.descripcion}</span></>, <strong>{p.porcentaje} %</strong>, <span className="whitespace-nowrap">{formatFecha(p.desde)}<span className="block text-xs text-gray-500">hasta {formatFecha(p.hasta)}</span></span>,
      bd.reservas.filter((r) => r.idPromocion === p.idPromocion).length, <Etiqueta tono={estado(p) === "Vigente" ? "verde" : estado(p) === "Programada" ? "azul" : "gris"}>{estado(p)}</Etiqueta>] }))}
    eliminar={acciones.eliminarPromocion} editar={(id, cerrar) => <FormPromocion promo={bd.promociones.find((p) => p.idPromocion === id)} onClose={cerrar} />} />;
}
function FormPromocion({ promo, onClose }: { promo?: Promocion; onClose: () => void }) {
  const { acciones } = useStore();
  const [d, setD] = useState({ codigo: promo?.codigo ?? "", descripcion: promo?.descripcion ?? "", porcentaje: String(promo?.porcentaje ?? 10), desde: promo?.desde ?? hoyISO(), hasta: promo?.hasta ?? sumarDias(hoyISO(), 30), activa: promo?.activa ?? true });
  return (
    <Formulario titulo={promo ? "Editar promoción" : "Agregar promoción"} onClose={onClose} onGuardar={() => acciones.guardarPromocion({ ...d, porcentaje: Number(d.porcentaje) }, promo?.idPromocion)}>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Código"><input className="campo uppercase" maxLength={20} value={d.codigo} onChange={(e) => setD({ ...d, codigo: e.target.value })} /></Campo>
        <Campo etiqueta="Descuento (%)"><input type="number" min={1} max={100} className="campo" value={d.porcentaje} onChange={(e) => setD({ ...d, porcentaje: e.target.value })} /></Campo>
        <Campo etiqueta="Desde"><input type="date" className="campo" value={d.desde} onChange={(e) => setD({ ...d, desde: e.target.value })} /></Campo>
        <Campo etiqueta="Hasta"><input type="date" className="campo" value={d.hasta} onChange={(e) => setD({ ...d, hasta: e.target.value })} /></Campo>
      </div>
      <Campo etiqueta="Descripción"><input className="campo" maxLength={150} value={d.descripcion} onChange={(e) => setD({ ...d, descripcion: e.target.value })} /></Campo>
      <Casilla etiqueta="Activa" marcada={d.activa} onChange={(activa) => setD({ ...d, activa })} />
    </Formulario>
  );
}

export function Clientes() {
  const { bd, acciones } = useStore();
  const lista = clientesVista(bd);
  return <Crud titulo="Clientes" texto="Los que cargás acá activan su acceso al registrarse con el mismo email" nuevo="Agregar cliente" estados={["Activo", "Suspendido"]} columnas={[{ titulo: "Cliente" }, { titulo: "Contacto" }, { titulo: "CI o RUC" }, { titulo: "Reservas", derecha: true }, { titulo: "Cuenta" }]}
    filas={lista.map((c) => ({ id: c.idCliente, nombre: c.nombre, texto: `${c.email} ${c.telefono} ${c.documento}`, estado: c.activo ? "Activo" : "Suspendido",
      extra: <BotonIcono titulo={c.activo ? `Suspender a ${c.nombre}` : `Reactivar a ${c.nombre}`} tono={c.activo ? "ambar" : "verde"} onClick={() => acciones.alternarCliente(c.idCliente)}>{c.activo ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}</BotonIcono>,
      celdas: [<strong className="font-medium">{c.nombre}</strong>, <span className="whitespace-nowrap">{c.telefono}<span className="block text-xs text-gray-500">{c.email || "sin email"}</span></span>, c.documento || "—", bd.reservas.filter((r) => r.idCliente === c.idCliente).length,
        <><Etiqueta tono={c.activo ? "verde" : "rojo"}>{c.activo ? "Activo" : "Suspendido"}</Etiqueta>{!c.tieneAcceso && <span className="mt-0.5 block text-xs text-gray-500">Sin acceso web</span>}</>] }))}
    eliminar={acciones.eliminarCliente} editar={(id, cerrar) => <FormCliente cliente={lista.find((c) => c.idCliente === id)} onClose={cerrar} />} />;
}
function FormCliente({ cliente, onClose }: { cliente?: ClienteVista; onClose: () => void }) {
  const { acciones } = useStore();
  const [d, setD] = useState<DatosCliente>({ nombre: cliente?.nombre ?? "", email: cliente?.email ?? "", telefono: cliente?.telefono ?? "", documento: cliente?.documento ?? "" });
  return (
    <Formulario titulo={cliente ? "Editar cliente" : "Agregar cliente"} onClose={onClose} onGuardar={() => acciones.guardarCliente(d, cliente?.idCliente)}>
      <Campo etiqueta="Nombre y apellido"><input className="campo" maxLength={100} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} /></Campo>
      <Campo etiqueta="Teléfono"><input type="tel" className="campo" maxLength={25} value={d.telefono} onChange={(e) => setD({ ...d, telefono: e.target.value })} /></Campo>
      <Campo etiqueta="Email"><input type="email" className="campo" maxLength={120} value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} /></Campo>
      <Campo etiqueta="CI o RUC (opcional)"><input className="campo" maxLength={20} value={d.documento} onChange={(e) => setD({ ...d, documento: e.target.value })} /></Campo>
    </Formulario>
  );
}

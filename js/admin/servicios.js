import { exigirPersonal, lista, ejecutar, ctx, esc, dinero, toast, datosFormulario, centavos } from "../sesion.js";
import { SERVICIOS_INICIALES } from "../servicios/catalogo.js";
import * as op from "../operaciones.js";

if (!await exigirPersonal("servicios.editar")) throw new Error("redirigido");
async function pintar() {
  const items = (await lista("servicios")).sort((a, b) => (a.orden || 0) - (b.orden || 0));
  document.querySelector("#cargar").hidden = items.length > 0;
  document.querySelector("#lista").innerHTML = items.length
    ? `<table><tr><th>Servicio</th><th>Precio</th><th>Duración</th><th>Estado</th><th></th></tr>${items.map((s) => `<tr><td>${esc(s.nombre)}</td><td>${s.precioCentavos == null ? "Cotizar" : dinero(s.precioCentavos)}</td><td>${esc(s.duracionMinutos)} min</td><td>${s.activo ? "Activo" : "Inactivo"}</td><td><button data-id="${esc(s.id)}" data-activo="${s.activo ? "1" : "0"}">${s.activo ? "Desactivar" : "Activar"}</button></td></tr>`).join("")}</table>`
    : `<p class="vacio">El catálogo está vacío.</p>`;
}
await pintar();
document.querySelector("#cargar").addEventListener("click", async () => {
  for (const servicio of SERVICIOS_INICIALES) {
    const resultado = await ejecutar((tx) => op.guardarServicio(tx, { ...ctx(), servicio }));
    if (!resultado.ok) return toast(resultado.mensaje, "error");
  }
  toast("Catálogo publicado");
  await pintar();
});
document.querySelector("#lista").addEventListener("click", async (evento) => {
  const boton = evento.target.closest("[data-id]");
  if (!boton) return;
  const actual = (await lista("servicios")).find((s) => s.id === boton.dataset.id);
  const resultado = await ejecutar((tx) => op.guardarServicio(tx, { ...ctx(), servicio: { ...actual, activo: boton.dataset.activo !== "1" } }));
  if (!resultado.ok) toast(resultado.mensaje, "error");
  else await pintar();
});
document.querySelector("form").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(evento.target);
  const resultado = await ejecutar((tx) => op.guardarServicio(tx, { ...ctx(), servicio: { id: datos.id.trim(), nombre: datos.nombre, resumen: datos.resumen, descripcion: datos.descripcion, precioCentavos: datos.precio === "" ? null : centavos(datos.precio), duracionMinutos: Number(datos.duracion), activo: true, categoria: "servicio", orden: 500, imagen: "assets/logos/logo.jpg", imagenAlt: datos.nombre, incluye: [], preciosPorTipo: {}, precioDesde: false, tiposVehiculo: [] } }));
  if (!resultado.ok) toast(resultado.mensaje, "error");
  else { toast("Servicio guardado"); await pintar(); }
});

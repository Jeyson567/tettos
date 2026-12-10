import { exigirPersonal, lista, ejecutar, ctx, esc, toast, datosFormulario } from "../sesion.js";
import * as op from "../operaciones.js";

if (!await exigirPersonal("inventario.editar")) throw new Error("redirigido");
async function pintar() {
  let items = [];
  try { items = await lista("inventario"); }
  catch { document.querySelector("#lista").innerHTML = `<p class="error">El inventario todavía no está autorizado en las reglas publicadas. No se escribió nada.</p>`; return; }
  document.querySelector("#lista").innerHTML = items.length
    ? `<table><tr><th>Producto</th><th>Existencia</th><th>Mínimo</th><th>Alerta</th></tr>${items.map((p) => `<tr><td>${esc(p.nombre)}</td><td>${esc(p.existencia)}</td><td>${esc(p.minimo || 0)}</td><td>${p.bajo ? "Bajo" : "Normal"}</td></tr>`).join("")}</table>`
    : `<p class="vacio">No hay productos.</p>`;
}
await pintar();
document.querySelector("form").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(evento.target);
  const resultado = await ejecutar((tx) => op.guardarProducto(tx, { ...ctx(), id: datos.id.trim(), nombre: datos.nombre, tipo: datos.tipo, cantidad: Number(datos.cantidad), minimo: Number(datos.minimo || 0) }));
  if (!resultado.ok) toast(resultado.mensaje, "error");
  else { toast("Inventario actualizado"); await pintar(); }
});

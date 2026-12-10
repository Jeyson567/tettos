import { exigirPersonal, lista, ejecutar, ctx, esc, dinero, centavos, toast, datosFormulario } from "../sesion.js";
import * as op from "../operaciones.js";

if (!await exigirPersonal("gastos.ver")) throw new Error("redirigido");
async function pintar() {
  let items = [];
  try { items = await lista("gastos"); }
  catch { document.querySelector("#lista").innerHTML = `<p class="error">Los gastos todavía no están autorizados en las reglas publicadas. No se escribió nada.</p>`; return; }
  document.querySelector("#lista").innerHTML = items.length
    ? `<table><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th>Monto</th><th>Responsable</th></tr>${items.map((g) => `<tr><td>${esc(g.fecha)}</td><td>${esc(g.categoria)}</td><td>${esc(g.descripcion)}</td><td>${dinero(g.montoCentavos)}</td><td>${esc(g.responsable || "")}</td></tr>`).join("")}</table>`
    : `<p class="vacio">No hay gastos.</p>`;
}
await pintar();
document.querySelector("form").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(evento.target);
  const resultado = await ejecutar((tx) => op.registrarGasto(tx, { ...ctx(), categoria: datos.categoria, descripcion: datos.descripcion, montoCentavos: centavos(datos.monto), responsable: datos.responsable, comprobante: datos.comprobante }));
  if (!resultado.ok) toast(resultado.mensaje, "error");
  else { toast("Gasto registrado"); await pintar(); }
});

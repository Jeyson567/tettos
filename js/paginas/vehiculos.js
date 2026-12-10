import { exigirCliente, sesion, lista, ejecutar, ctx, esc, toast, datosFormulario, subirImagen } from "../sesion.js";
import { TIPOS_VEHICULO } from "../domain.js";
import * as op from "../operaciones.js";

if (!await exigirCliente()) throw new Error("redirigido");
document.querySelector("[name=tipo]").innerHTML = TIPOS_VEHICULO.map((t) => `<option value="${esc(t.id)}">${esc(t.nombre)}</option>`).join("");

async function pintar() {
  const autos = await lista("vehiculos", [["ownerUid", "==", sesion.usuario.uid]]);
  document.querySelector("#lista").innerHTML = autos.length
    ? `<table><tr><th>Vehículo</th><th>Placa</th><th>Año</th></tr>${autos.map((v) => `<tr><td>${esc(v.marca)} ${esc(v.modelo)} · ${esc(v.color)}</td><td>${esc(v.placa || "Sin placa")}</td><td>${esc(v.anio)}</td></tr>`).join("")}</table>`
    : `<p class="vacio">Todavía no registra vehículos.</p>`;
}
await pintar();
document.querySelector("form").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(evento.target);
  const boton = evento.target.querySelector("button");
  boton.disabled = true;
  try {
    let fotoPath = "";
    const archivo = evento.target.foto.files[0];
    if (archivo) fotoPath = (await subirImagen(`vehiculos/${sesion.usuario.uid}/${crypto.randomUUID()}.jpg`, archivo)).ruta;
    const resultado = await ejecutar((tx) => op.guardarVehiculo(tx, { ...ctx(), datos: { ...datos, anio: Number(datos.anio), fotoPath } }));
    if (!resultado.ok) toast(resultado.mensaje, "error");
    else { toast("Vehículo guardado"); evento.target.reset(); await pintar(); }
  } catch (error) {
    toast(error.message, "error");
  }
  boton.disabled = false;
});

import { exigirCliente, sesion, configuracion, lista, leer, ejecutar, ctx, esc, toast, datosFormulario } from "../sesion.js";
import { disponibilidadDelDia } from "../domain.js";
import * as op from "../operaciones.js";

if (!await exigirCliente()) throw new Error("redirigido");
const config = configuracion();
let horaElegida = "";
const vehiculos = await lista("vehiculos", [["ownerUid", "==", sesion.usuario.uid]]);
const servicios = await lista("servicios", [["activo", "==", true]]);
const select = document.querySelector("[name=vehiculoId]");
select.innerHTML = vehiculos.map((v) => `<option value="${esc(v.id)}">${esc(v.marca)} ${esc(v.modelo)} · ${esc(v.placa || "sin placa")}</option>`).join("") || `<option value="">Registre un vehículo primero</option>`;
document.querySelector("#servicios").innerHTML = servicios.map((s) => `<label class="check"><input type="checkbox" name="servicio" value="${esc(s.id)}" data-minutos="${esc(s.duracionMinutos || 60)}"><span>${esc(s.nombre)}</span></label>`).join("") || `<p class="vacio">El catálogo todavía no está publicado.</p>`;
const fecha = document.querySelector("[name=fecha]");
fecha.min = new Date().toLocaleDateString("en-CA", { timeZone: "America/Guatemala" });
fecha.value = fecha.min;

async function pintarHoras() {
  const minutos = [...document.querySelectorAll("input[name=servicio]:checked")].reduce((suma, n) => suma + Number(n.dataset.minutos || 60), 0) || 60;
  const agenda = await leer(`agenda/${fecha.value}`);
  const opciones = disponibilidadDelDia({ agenda, config, duracionMinutos: minutos, fecha: fecha.value, ahora: new Date() });
  document.querySelector("#horas").innerHTML = opciones.map((o) => `<button type="button" data-hora="${esc(o.hora)}" ${o.disponible ? "" : "disabled"} class="${horaElegida === o.hora ? "elegida" : ""}">${esc(o.hora)}${o.disponible ? "" : " no"}</button>`).join("");
}
fecha.addEventListener("change", pintarHoras);
document.querySelector("#servicios").addEventListener("change", pintarHoras);
document.querySelector("#horas").addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-hora]");
  if (!boton || boton.disabled) return;
  horaElegida = boton.dataset.hora;
  pintarHoras();
});
await pintarHoras();

document.querySelector("form").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (!horaElegida) return toast("Seleccione un horario disponible.", "error");
  const datos = datosFormulario(evento.target);
  const servicioIds = [...evento.target.querySelectorAll("input[name=servicio]:checked")].map((n) => n.value);
  if (!servicioIds.length) return toast("Seleccione al menos un servicio.", "error");
  const boton = evento.target.querySelector("[type=submit]");
  boton.disabled = true;
  const resultado = await ejecutar((tx) => op.crearSolicitudReserva(tx, {
    ...ctx(),
    id: crypto.randomUUID(),
    cliente: { uid: sesion.usuario.uid, nombre: sesion.perfil.nombre, telefono: sesion.perfil.telefono || "" },
    vehiculoId: datos.vehiculoId,
    servicioIds,
    fecha: datos.fecha,
    hora: horaElegida,
    observaciones: datos.observaciones,
    cuponCodigo: datos.cupon,
  }));
  boton.disabled = false;
  if (!resultado.ok) return toast(resultado.mensaje, "error");
  location.href = `mis-reservas.html?id=${resultado.reserva.id}`;
});

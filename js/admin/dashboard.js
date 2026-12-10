import { exigirPersonal, permitido, leer, lista, hoy, dinero, esc, configuracion } from "../sesion.js";

if (!await exigirPersonal()) throw new Error("redirigido");
const config = configuracion();
const espacios = [];
for (let n = 1; n <= (config.capacidadSimultanea || 4); n += 1) {
  const espacio = await leer(`espacios/${n}`);
  if (espacio) espacios.push(espacio);
}
const pendientes = await lista("reservas", [["estado", "==", "pendiente_aprobacion"]]);
const activas = await lista("ordenes", [["estado", "in", ["recibida", "en_inspeccion", "en_proceso", "en_revision_final", "listo_para_entregar"]]]);
document.querySelector("#dentro").textContent = espacios.filter((e) => e.estado !== "disponible").length;
document.querySelector("#libres").textContent = espacios.filter((e) => e.estado === "disponible").length;
document.querySelector("#pendientes").textContent = pendientes.length;
document.querySelector("#listas").textContent = activas.filter((o) => o.estado === "listo_para_entregar").length;
const ingresos = document.querySelector("#ingresos");
if (permitido("ingresos.ver")) {
  const dia = await leer(`metricas_diarias/${hoy()}`);
  const mes = await leer(`metricas_mensuales/${hoy().slice(0, 7)}`);
  ingresos.hidden = false;
  document.querySelector("#hoy").textContent = dinero(dia?.ingresosCentavos || 0);
  document.querySelector("#mes").textContent = dinero(mes?.ingresosCentavos || 0);
}
document.querySelector("#avisos").innerHTML = pendientes.slice(0, 5).map((r) => `<p><a href="reservas.html?id=${esc(r.id)}">${esc(r.fecha)} ${esc(r.hora)}</a> · ${esc(r.clienteNombre || "Cliente")}</p>`).join("") || `<p class="vacio">No hay solicitudes pendientes.</p>`;

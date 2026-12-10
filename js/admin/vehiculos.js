import { exigirPersonal, lista, esc } from "../sesion.js";

if (!await exigirPersonal()) throw new Error("redirigido");
const autos = await lista("vehiculos");
document.querySelector("#lista").innerHTML = autos.length
  ? `<table><tr><th>Vehículo</th><th>Placa</th><th>Dueño</th></tr>${autos.map((v) => `<tr><td>${esc(v.marca)} ${esc(v.modelo)} ${esc(v.anio)} · ${esc(v.color)}</td><td>${esc(v.placa || "Sin placa")}</td><td>${esc(v.ownerUid)}</td></tr>`).join("")}</table>`
  : `<p class="vacio">No hay vehículos registrados.</p>`;

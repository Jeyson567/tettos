import { exigirPersonal, lista, esc, configuracion } from "../sesion.js";
import { esClienteFrecuente } from "../domain.js";

if (!await exigirPersonal("clientes.ver")) throw new Error("redirigido");
const config = configuracion();
const filtro = document.querySelector("#filtro");
const personas = (await lista("usuarios")).filter((u) => u.role === "cliente");
function pintar() {
  const texto = filtro.value.trim().toLowerCase();
  const visibles = personas.filter((p) => `${p.nombre} ${p.telefono} ${p.email}`.toLowerCase().includes(texto));
  document.querySelector("#lista").innerHTML = visibles.length
    ? `<table><tr><th>Nombre</th><th>Teléfono</th><th>Correo</th><th>Visitas</th></tr>${visibles.map((p) => `<tr><td>${esc(p.nombre)}</td><td>${esc(p.telefono || "")}</td><td>${esc(p.email || "")}</td><td>${esc(p.serviciosEntregados || 0)}${esClienteFrecuente(p.serviciosEntregados, config) ? " · frecuente" : ""}</td></tr>`).join("")}</table>`
    : `<p class="vacio">No hay clientes que coincidan.</p>`;
}
filtro.addEventListener("input", pintar);
pintar();

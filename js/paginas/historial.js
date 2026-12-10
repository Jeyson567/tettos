import { exigirCliente, sesion, lista, esc, dinero } from "../sesion.js";
import { etiquetaEstado } from "../domain.js";

if (!await exigirCliente()) throw new Error("redirigido");
const ordenes = await lista("ordenes", [["clienteUid", "==", sesion.usuario.uid]]);
document.querySelector("#ordenes").innerHTML = ordenes.length
  ? `<table><tr><th>Orden</th><th>Estado</th><th>Total</th><th>Saldo</th></tr>${ordenes.map((o) => `<tr><td>${esc(String(o.numero || "").padStart(6, "0"))}</td><td>${esc(etiquetaEstado(o.estado))}</td><td>${dinero(o.totalCentavos)}</td><td>${dinero(o.saldoCentavos)}</td></tr>`).join("")}</table>`
  : `<p class="vacio">Todavía no hay servicios en su historial.</p>`;
let pagos = [];
try { pagos = await lista("pagos", [["clienteUid", "==", sesion.usuario.uid]]); } catch { pagos = []; }
document.querySelector("#pagos").innerHTML = pagos.length
  ? `<table><tr><th>Fecha</th><th>Monto</th><th>Método</th><th>Estado</th></tr>${pagos.map((p) => `<tr><td>${esc(p.fechaGuatemala || "")}</td><td>${dinero(p.montoCentavos)}</td><td>${esc(p.metodo)}</td><td>${p.anulado ? "Anulado" : "Vigente"}</td></tr>`).join("")}</table>`
  : `<p class="vacio">No hay pagos registrados a su nombre.</p>`;

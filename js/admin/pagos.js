import { exigirPersonal, lista, dinero, esc } from "../sesion.js";

if (!await exigirPersonal("pagos.registrar")) throw new Error("redirigido");
const pagos = await lista("pagos");
document.querySelector("#lista").innerHTML = pagos.length
  ? `<table><tr><th>Fecha</th><th>Monto</th><th>Método</th><th>Estado</th><th>Orden</th></tr>${pagos.map((p) => `<tr><td>${esc(p.fechaGuatemala || "")}</td><td>${dinero(p.montoCentavos)}</td><td>${esc(p.metodo)}</td><td>${p.anulado ? "Anulado" : "Vigente"}</td><td><a href="ordenes.html?id=${esc(p.ordenId)}">Abrir</a></td></tr>`).join("")}</table>`
  : `<p class="vacio">No hay pagos. El cobro se registra en la orden, con la caja abierta.</p>`;

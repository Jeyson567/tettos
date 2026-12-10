import { exigirPersonal, lista, hoy, dinero, esc } from "../sesion.js";

if (!await exigirPersonal("ingresos.ver")) throw new Error("redirigido");
const pagos = (await lista("pagos")).filter((p) => p.fechaGuatemala === hoy() && p.anulado !== true);
const total = pagos.reduce((suma, p) => suma + (p.montoCentavos || 0), 0);
document.querySelector("#total").textContent = dinero(total);
document.querySelector("#lista").innerHTML = pagos.length
  ? `<table><tr><th>Orden</th><th>Método</th><th>Monto</th></tr>${pagos.map((p) => `<tr><td>${esc(p.ordenNumero || p.ordenId)}</td><td>${esc(p.metodo)}</td><td>${dinero(p.montoCentavos)}</td></tr>`).join("")}</table>`
  : `<p class="vacio">Hoy no hay ventas registradas.</p>`;

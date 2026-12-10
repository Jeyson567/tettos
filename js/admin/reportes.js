import { exigirPersonal, leer, lista, hoy, dinero, esc } from "../sesion.js";

if (!await exigirPersonal("reportes.ver")) throw new Error("redirigido");
const dia = await leer(`metricas_diarias/${hoy()}`);
const mes = await leer(`metricas_mensuales/${hoy().slice(0, 7)}`);
let gastos = [];
try { gastos = (await lista("gastos")).filter((g) => (g.fecha || "").startsWith(hoy().slice(0, 7)) && g.anulado !== true); } catch { gastos = []; }
const egresos = gastos.reduce((suma, g) => suma + (g.montoCentavos || 0), 0);
const ingresos = mes?.ingresosCentavos || 0;
document.querySelector("#hoy").textContent = dinero(dia?.ingresosCentavos || 0);
document.querySelector("#mes").textContent = dinero(ingresos);
document.querySelector("#gastos").textContent = dinero(egresos);
document.querySelector("#utilidad").textContent = dinero(ingresos - egresos);
const vendidos = await lista("metricas_servicios");
document.querySelector("#servicios").innerHTML = vendidos.length
  ? `<table><tr><th>Servicio</th><th>Cantidad</th></tr>${vendidos.sort((a, b) => (b.cantidad || 0) - (a.cantidad || 0)).map((s) => `<tr><td>${esc(s.nombre)}</td><td>${esc(s.cantidad || 0)}</td></tr>`).join("")}</table>`
  : `<p class="vacio">Aún no hay entregas contabilizadas.</p>`;

import { exigirPersonal, leer, lista, ejecutar, ctx, esc, dinero, centavos, toast, datosFormulario } from "../sesion.js";
import * as op from "../operaciones.js";

if (!await exigirPersonal("caja.gestionar")) throw new Error("redirigido");
const actual = await leer("caja/actual");
const movimientos = actual ? (await lista("caja_movimientos")).filter((m) => m.sesionId === actual.sesionId) : [];
const historial = await lista("caja_historial");
const esperado = actual?.estado === "abierta" ? (actual.fondoInicialCentavos || 0) + (actual.ingresosEfectivoCentavos || 0) - (actual.egresosCentavos || 0) : null;
document.querySelector("#estado").innerHTML = actual?.estado === "abierta"
  ? `<p>Abierta por ${esc(actual.abiertaNombre)}. Fondo ${dinero(actual.fondoInicialCentavos)}. Efectivo esperado ${dinero(esperado)}.</p><ul>${movimientos.map((m) => `<li>${esc(m.tipo)} ${dinero(m.montoCentavos)} · ${esc(m.motivo || m.referencia || "")}</li>`).join("") || "<li>Sin movimientos.</li>"}</ul>`
  : `<p class="vacio">No hay caja abierta.</p>`;
document.querySelector("#apertura").hidden = actual?.estado === "abierta";
document.querySelector("#movimiento").hidden = actual?.estado !== "abierta";
document.querySelector("#cierre").hidden = actual?.estado !== "abierta";
document.querySelector("#historial").innerHTML = historial.map((h) => `<p>${esc(h.cerradaEn || "")}: esperado ${dinero(h.totalEsperadoCentavos)}, contado ${dinero(h.totalContadoCentavos)}, diferencia ${dinero(h.diferenciaCentavos)}</p>`).join("") || `<p class="vacio">No hay cierres.</p>`;
document.querySelector("#apertura").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(evento.target);
  const resultado = await ejecutar((tx) => op.abrirCaja(tx, { ...ctx(), fondoInicialCentavos: centavos(datos.fondo) }));
  if (!resultado.ok) toast(resultado.mensaje, "error"); else location.reload();
});
document.querySelector("#movimiento").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(evento.target);
  const resultado = await ejecutar((tx) => op.movimientoCaja(tx, { ...ctx(), tipo: datos.tipo, montoCentavos: centavos(datos.monto), motivo: datos.motivo }));
  if (!resultado.ok) toast(resultado.mensaje, "error"); else location.reload();
});
document.querySelector("#cierre").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(evento.target);
  const resultado = await ejecutar((tx) => op.cerrarCaja(tx, { ...ctx(), totalContadoCentavos: centavos(datos.contado), observacion: datos.observacion }));
  if (!resultado.ok) toast(resultado.mensaje, "error"); else location.reload();
});

import { exigirPersonal, lista, ejecutar, ctx, esc, toast, configuracion } from "../sesion.js";
import * as op from "../operaciones.js";

if (!await exigirPersonal("fidelizacion.canjear")) throw new Error("redirigido");
const umbral = configuracion().visitasParaFrecuente || 5;
const clientes = (await lista("usuarios")).filter((u) => u.role === "cliente");
document.querySelector("#umbral").textContent = String(umbral);
document.querySelector("#lista").innerHTML = clientes.length
  ? clientes.map((c) => `<article class="tarjeta"><h2>${esc(c.nombre)}</h2><p>Visitas: ${esc(c.serviciosEntregados || 0)} de ${esc(umbral)}</p>${(c.serviciosEntregados || 0) >= umbral ? `<button class="btn" data-id="${esc(c.id)}">Entregar beneficio</button>` : `<p>Aún no alcanza el nivel.</p>`}</article>`).join("")
  : `<p class="vacio">No hay clientes.</p>`;
document.querySelector("#lista").addEventListener("click", async (evento) => {
  const boton = evento.target.closest("[data-id]");
  if (!boton) return;
  const resultado = await ejecutar((tx) => op.registrarCanje(tx, { ...ctx(), clienteUid: boton.dataset.id }));
  if (!resultado.ok) toast(resultado.mensaje, "error");
  else toast("Beneficio registrado una sola vez para este nivel.");
});

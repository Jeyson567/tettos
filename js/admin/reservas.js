import { exigirPersonal, lista, leer, ejecutar, ctx, esc, toast, dinero, hoy } from "../sesion.js";
import { etiquetaEstado } from "../domain.js";
import * as op from "../operaciones.js";

if (!await exigirPersonal("reservas.gestionar")) throw new Error("redirigido");
const id = new URLSearchParams(location.search).get("id");
const zona = document.querySelector("#lista");
if (!id) {
  const items = (await lista("reservas", [["estado", "==", "pendiente_aprobacion"]])).concat(await lista("reservas", [["fecha", "==", hoy()]]));
  const unicos = [...new Map(items.map((r) => [r.id, r])).values()];
  zona.innerHTML = unicos.length
    ? `<table><tr><th>Cuándo</th><th>Cliente</th><th>Estado</th><th></th></tr>${unicos.map((r) => `<tr><td>${esc(r.fecha)} ${esc(r.hora)}</td><td>${esc(r.clienteNombre)}</td><td>${esc(etiquetaEstado(r.estado))}</td><td><a href="reservas.html?id=${esc(r.id)}">Abrir</a></td></tr>`).join("")}</table>`
    : `<p class="vacio">No hay solicitudes pendientes ni reservas de hoy.</p>`;
} else {
  const reserva = await leer(`reservas/${id}`);
  if (!reserva) zona.innerHTML = `<p class="vacio">No existe.</p>`;
  else {
    zona.innerHTML = `<article class="tarjeta"><h1>${esc(reserva.clienteNombre)}</h1><p>${esc(reserva.clienteTelefono)} · ${esc(reserva.vehiculoResumen)}</p><p>${esc(reserva.fecha)} ${esc(reserva.hora)} · ${esc(etiquetaEstado(reserva.estado))}</p>${(reserva.servicios || []).map((s) => `<p>${esc(s.nombre)} ${s.porConfirmar ? `<input data-precio="${esc(s.servicioId)}" type="number" min="0" step="0.01" placeholder="Precio Q">` : dinero(s.precioCentavos)}</p>`).join("")}<div class="fila">${reserva.porConfirmar ? `<button class="btn" id="precios">Guardar precios</button>` : ""}${reserva.estado === "pendiente_aprobacion" && !reserva.porConfirmar ? `<button class="btn" id="aprobar">Aprobar</button>` : ""}${reserva.estado === "pendiente_aprobacion" ? `<button class="btn peligro" id="rechazar">Rechazar</button>` : ""}${reserva.estado === "aprobada" ? `<button class="btn" id="recibir">Recibir vehículo</button><button class="btn secundario" id="ausente">No se presentó</button>` : ""}</div><p><a href="reservas.html">Volver</a></p></article>`;
    const actuar = async (fn) => {
      const resultado = await ejecutar(fn);
      if (!resultado.ok) toast(resultado.mensaje, "error");
      else if (resultado.orden?.id) location.href = `ordenes.html?id=${resultado.orden.id}`;
      else location.reload();
    };
    document.querySelector("#aprobar")?.addEventListener("click", () => actuar((tx) => op.aprobarReserva(tx, { ...ctx(), reservaId: id })));
    document.querySelector("#rechazar")?.addEventListener("click", () => {
      const motivo = prompt("Motivo del rechazo");
      if (motivo) actuar((tx) => op.rechazarReserva(tx, { ...ctx(), reservaId: id, motivo }));
    });
    document.querySelector("#recibir")?.addEventListener("click", () => actuar((tx) => op.recibirVehiculo(tx, { ...ctx(), reservaId: id })));
    document.querySelector("#ausente")?.addEventListener("click", () => actuar((tx) => op.marcarNoAsistio(tx, { ...ctx(), reservaId: id, motivo: "No se presentó" })));
    document.querySelector("#precios")?.addEventListener("click", () => {
      const precios = {};
      document.querySelectorAll("[data-precio]").forEach((input) => { precios[input.dataset.precio] = Math.round(Number(input.value) * 100); });
      actuar((tx) => op.confirmarPrecios(tx, { ...ctx(), reservaId: id, precios }));
    });
  }
}

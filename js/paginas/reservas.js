import { exigirCliente, sesion, lista, leer, ejecutar, ctx, esc, toast, dinero } from "../sesion.js";
import { etiquetaEstado } from "../domain.js";
import * as op from "../operaciones.js";

if (!await exigirCliente()) throw new Error("redirigido");
const id = new URLSearchParams(location.search).get("id");
const zona = document.querySelector("#lista");
if (id) {
  const reserva = await leer(`reservas/${id}`);
  if (!reserva || reserva.clienteUid !== sesion.usuario.uid) {
    zona.innerHTML = `<p class="error">Esa reserva no existe o no le pertenece.</p>`;
  } else {
    const orden = reserva.ordenId ? await leer(`ordenes/${reserva.ordenId}`) : null;
    zona.innerHTML = `<article class="tarjeta"><h1>${esc(reserva.fecha)} ${esc(reserva.hora)}</h1><p class="estado">${esc(etiquetaEstado(orden?.estado || reserva.estado))}</p><p>${esc(reserva.vehiculoResumen || "")}</p><ul>${(reserva.servicios || []).map((s) => `<li>${esc(s.nombre)} · ${s.precioCentavos == null ? "Por confirmar" : dinero(s.precioCentavos)}</li>`).join("")}</ul><p>Total ${reserva.totalCentavos == null ? "por confirmar" : dinero(reserva.totalCentavos)}</p>${reserva.estado === "pendiente_aprobacion" ? `<button class="btn peligro" id="cancelar">Cancelar solicitud</button>` : ""}<p><a href="mis-reservas.html">Volver al listado</a></p></article>`;
    document.querySelector("#cancelar")?.addEventListener("click", async () => {
      const motivo = prompt("Motivo de la cancelación");
      if (!motivo) return;
      const resultado = await ejecutar((tx) => op.cancelarReserva(tx, { ...ctx(), reservaId: id, motivo }));
      if (!resultado.ok) toast(resultado.mensaje, "error");
      else location.reload();
    });
  }
} else {
  const items = await lista("reservas", [["clienteUid", "==", sesion.usuario.uid]]);
  zona.innerHTML = items.length
    ? `<table><tr><th>Cuándo</th><th>Estado</th><th></th></tr>${items.map((r) => `<tr><td>${esc(r.fecha)} ${esc(r.hora)}</td><td>${esc(etiquetaEstado(r.estado))}</td><td><a href="mis-reservas.html?id=${esc(r.id)}">Ver</a></td></tr>`).join("")}</table>`
    : `<p class="vacio">No tiene solicitudes. <a href="reservar.html">Pedir una cita</a></p>`;
}

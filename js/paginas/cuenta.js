import { exigirCliente, sesion, configuracion, esc, lista } from "../sesion.js";
import { esClienteFrecuente } from "../domain.js";

if (!await exigirCliente()) throw new Error("redirigido");
const config = configuracion();
const visitas = sesion.perfil?.serviciosEntregados || 0;
document.querySelector("#nombre").textContent = sesion.perfil?.nombre || "Cliente";
document.querySelector("#correo").textContent = sesion.usuario.email || "";
document.querySelector("#telefono").textContent = sesion.perfil?.telefono || "Sin teléfono";
document.querySelector("#visitas").textContent = `${visitas} visitas entregadas. Cliente frecuente desde ${config.visitasParaFrecuente}.`;
document.querySelector("#nivel").textContent = esClienteFrecuente(visitas, config) ? "Nivel: frecuente" : "Nivel: en progreso";
const avisos = document.querySelector("#avisos");
try {
  const notas = await lista("notificaciones", [["destinatarioUid", "==", sesion.usuario.uid]]);
  avisos.innerHTML = notas.length
    ? notas.map((n) => `<article class="tarjeta"><strong>${esc(n.titulo)}</strong><p>${esc(n.cuerpo)}</p></article>`).join("")
    : `<p class="vacio">No tiene avisos.</p>`;
} catch (error) {
  avisos.innerHTML = `<p class="error">${esc(error.message)}</p>`;
}

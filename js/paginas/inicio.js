import { preparar, configuracion, lista, esc, sesion } from "../sesion.js";
import { enlaceWhatsapp } from "../domain.js";
import { tarjetaServicio } from "./tarjetas.js";

await preparar();
const config = configuracion();
document.querySelector("#resumen").textContent = `Atención de ${config.horaApertura} a ${config.horaCierre}. Capacidad: ${config.capacidadSimultanea} vehículos al mismo tiempo. La solicitud no queda confirmada hasta que el local la apruebe.`;
document.querySelector("#direccion").textContent = config.direccion;
const nota = document.querySelector("#config-nota");
if (!sesion.config) {
  nota.hidden = false;
  nota.textContent = "La configuración del negocio todavía no está guardada. Se muestran los valores de referencia.";
}
const whats = document.querySelector("#whatsapp");
whats.href = enlaceWhatsapp(config.whatsapp, "Hola, quiero información de TETTO'S Car Wash 2.0");
whats.textContent = `WhatsApp ${config.telefono}`;
if (config.googleMapsResena) {
  const enlace = document.querySelector("#resena");
  enlace.hidden = false;
  enlace.href = config.googleMapsResena;
}
try {
  const promos = await lista("promociones", [["activo", "==", true]]);
  document.querySelector("#promos").innerHTML = promos.length
    ? promos.map((p) => `<p><strong>${esc(p.nombre)}</strong><br>${esc(p.descripcion || "")}</p>`).join("")
    : `<p class="vacio">No hay promociones activas.</p>`;
} catch {
  document.querySelector("#promos").innerHTML = `<p class="vacio">No hay promociones activas.</p>`;
}
try {
  const servicios = (await lista("servicios", [["activo", "==", true]])).sort((a, b) => (a.orden || 0) - (b.orden || 0));
  document.querySelector("#servicios").innerHTML = servicios.length
    ? servicios.slice(0, 6).map((s) => tarjetaServicio(s, esc)).join("") + `<p><a href="servicios.html">Ver todo el catálogo</a></p>`
    : `<p class="vacio">El catálogo todavía no está cargado. El administrador lo publica desde el panel.</p>`;
} catch (error) {
  document.querySelector("#servicios").innerHTML = `<p class="error">No se pudo leer el catálogo. ${esc(error.message)}</p>`;
}

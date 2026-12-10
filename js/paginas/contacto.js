import { preparar, configuracion, esc } from "../sesion.js";
import { enlaceWhatsapp } from "../domain.js";

await preparar();
const config = configuracion();
document.querySelector("#direccion").textContent = config.direccion;
document.querySelector("#horario").textContent = `${config.horaApertura} a ${config.horaCierre}, todos los días salvo cierre configurado.`;
document.querySelector("#telefono").textContent = config.telefono;
const whats = document.querySelector("#whatsapp");
whats.href = enlaceWhatsapp(config.whatsapp, "Hola, quiero información de TETTO'S Car Wash 2.0");
document.querySelector("#lobby").textContent = `${location.origin}${location.pathname.replace(/[^/]*$/, "")}`;
const resena = document.querySelector("#resena");
if (config.googleMapsResena) {
  resena.hidden = false;
  resena.href = config.googleMapsResena;
} else {
  document.querySelector("#sin-resena").hidden = false;
}
document.querySelector("#nota").textContent = sesionConfig(config);
function sesionConfig(configActual) {
  return configActual.nombre || "TETTO'S CAR WASH 2.0";
}
void esc;

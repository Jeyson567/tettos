import { formatoQuetzales } from "../domain.js";
import { archivo } from "../rutas.js";

export function tarjetaServicio(servicio, esc) {
  const precio = servicio.precioDesde
    ? `Desde ${formatoQuetzales(servicio.precioCentavos)}`
    : servicio.precioCentavos == null
      ? "Precio por cotizar"
      : formatoQuetzales(servicio.precioCentavos);
  return `<article class="tarjeta servicio"><img src="${esc(archivo(servicio.imagen || "assets/logos/logo.jpg"))}" alt="${esc(servicio.imagenAlt || servicio.nombre)}"><h2>${esc(servicio.nombre)}</h2><p>${esc(servicio.resumen || servicio.descripcion || "")}</p><p class="precio">${esc(precio)}</p><p>${esc(servicio.duracionMinutos || "")} min estimados</p></article>`;
}

import { preparar, lista, esc } from "../sesion.js";
import { tarjetaServicio } from "./tarjetas.js";

await preparar();
const zona = document.querySelector("#catalogo");
try {
  const servicios = (await lista("servicios", [["activo", "==", true]])).sort((a, b) => (a.orden || 0) - (b.orden || 0));
  zona.innerHTML = servicios.length
    ? servicios.map((s) => tarjetaServicio(s, esc)).join("")
    : `<p class="vacio">No hay servicios activos. Cuando administración cargue el catálogo, los precios aparecerán aquí.</p>`;
} catch (error) {
  zona.innerHTML = `<p class="error">No se pudo leer el catálogo. ${esc(error.message)}</p>`;
}

import { CONFIG_INICIAL } from "../public/js/domain.js";
import { SERVICIOS_INICIALES, tarifaDesdeServicios } from "../public/js/catalogo.js";

export { CONFIG_INICIAL };

export const SERVICIOS_BASE = {
  lista: SERVICIOS_INICIALES,
  tarifa: tarifaDesdeServicios(SERVICIOS_INICIALES, "2026-12-01T00:00:00.000Z"),
};

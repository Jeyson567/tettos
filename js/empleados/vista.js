import { ROLES } from "../domain.js";

export function vistaEmpleados(personas, esc) {
  const filas = personas
    .filter((p) => p.role !== "cliente")
    .map((p) => `<tr><td>${esc(p.nombre)}</td><td>${esc(p.role)}</td><td>${p.activo === false ? "Inactivo" : "Activo"}</td></tr>`)
    .join("");
  const opciones = ROLES.filter((rol) => rol !== "cliente").map((rol) => `<option value="${esc(rol)}">${esc(rol)}</option>`).join("");
  return `<h1>Empleados</h1><table><tr><th>Nombre</th><th>Puesto</th><th>Estado</th></tr>${filas || `<tr><td colspan="3">No hay empleados.</td></tr>`}</table><form class="tarjeta" data-form="personal"><h2>Crear usuario de personal</h2><label class="campo"><span>Nombre</span><input name="nombre" required></label><label class="campo"><span>Correo</span><input name="email" type="email" required></label><label class="campo"><span>Contraseña temporal</span><input name="password" type="password" minlength="8" required></label><label class="campo"><span>Puesto</span><select name="role">${opciones}</select></label><button class="btn">Crear usuario</button></form><p class="nota">El rol se guarda en Firestore y las reglas lo exigen. Cambiar el navegador no concede permisos.</p>`;
}

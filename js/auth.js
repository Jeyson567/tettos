export function destinoSegunRol(rol) {
  return rol === "administrador" || rol === "recepcion" || rol === "operador" || rol === "caja" ? "#/panel" : "#/";
}

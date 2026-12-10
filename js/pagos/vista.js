export function vistaPagos(pagos, dinero, esc) {
  const filas = pagos
    .map((p) => `<tr><td>${esc(p.creadaEn || p.fechaGuatemala || "")}</td><td>${dinero(p.montoCentavos)}</td><td>${esc(p.metodo)}</td><td>${p.anulado ? "Anulado" : "Vigente"}</td><td>${esc(p.ordenId || "")}</td></tr>`)
    .join("");
  return `<h1>Pagos</h1><p class="ayuda">El cobro se registra desde la orden, con la caja abierta. Aquí se consulta el historial.</p><table><tr><th>Cuándo</th><th>Monto</th><th>Método</th><th>Estado</th><th>Orden</th></tr>${filas || `<tr><td colspan="5">No hay pagos.</td></tr>`}</table>`;
}

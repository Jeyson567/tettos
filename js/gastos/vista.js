export function vistaGastos(gastos, dinero, esc) {
  const filas = gastos
    .slice()
    .sort((a, b) => (b.creadoEn || "").localeCompare(a.creadoEn || ""))
    .map((g) => `<tr><td>${esc(g.fecha)}</td><td>${esc(g.categoria)}</td><td>${esc(g.descripcion)}</td><td>${dinero(g.montoCentavos)}</td><td>${esc(g.responsable || "")}</td><td>${g.anulado ? "Anulado" : "Vigente"}</td></tr>`)
    .join("");
  return `<h1>Gastos</h1><form class="tarjeta" data-form="gasto"><label class="campo"><span>Categoría</span><input name="categoria" required maxlength="40"></label><label class="campo"><span>Descripción</span><input name="descripcion" required maxlength="200"></label><label class="campo"><span>Monto en quetzales</span><input name="monto" type="number" min="0.01" step="0.01" required></label><label class="campo"><span>Responsable</span><input name="responsable" maxlength="80"></label><label class="campo"><span>Comprobante, si lo tiene</span><input name="comprobante" maxlength="200"></label><button class="btn">Registrar gasto</button></form><h2>Historial</h2><table><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th>Monto</th><th>Responsable</th><th>Estado</th></tr>${filas || `<tr><td colspan="6">No hay gastos.</td></tr>`}</table>`;
}

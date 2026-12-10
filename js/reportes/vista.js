export function vistaReportes({ dia, mes, vendidos, gastos, dinero, esc }) {
  const ingresos = mes?.ingresosCentavos || 0;
  const egresos = gastos.reduce((suma, gasto) => suma + (gasto.anulado ? 0 : gasto.montoCentavos || 0), 0);
  const filas = vendidos
    .slice()
    .sort((a, b) => (b.cantidad || 0) - (a.cantidad || 0))
    .map((s) => `<tr><td>${esc(s.nombre)}</td><td>${esc(s.cantidad || 0)}</td></tr>`)
    .join("");
  return `<h1>Reportes</h1><div class="kpis"><article class="tarjeta kpi"><strong>${dinero(dia?.ingresosCentavos || 0)}</strong><span>Ventas de hoy</span></article><article class="tarjeta kpi"><strong>${dinero(ingresos)}</strong><span>Ventas del mes</span></article><article class="tarjeta kpi"><strong>${dinero(egresos)}</strong><span>Gastos registrados</span></article><article class="tarjeta kpi"><strong>${dinero(ingresos - egresos)}</strong><span>Utilidad estimada del mes</span></article></div><p class="ayuda">La utilidad resta los gastos guardados a los ingresos del mes. No incluye costos que no se hayan registrado.</p><h2>Servicios entregados</h2><table><tr><th>Servicio</th><th>Cantidad</th></tr>${filas || `<tr><td colspan="2">Aún no hay entregas contabilizadas.</td></tr>`}</table>`;
}

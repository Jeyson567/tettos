export function vistaFidelizacion({ clientes, umbral, esc }) {
  const filas = clientes
    .map((c) => `<article class="tarjeta"><h2>${esc(c.nombre)}</h2><p>Visitas entregadas: ${esc(c.serviciosEntregados || 0)} de ${esc(umbral)}</p>${(c.serviciosEntregados || 0) >= umbral ? `<button class="btn" data-accion="canje" data-id="${esc(c.id)}">Entregar beneficio</button>` : `<p class="ayuda">Aún no alcanza el nivel.</p>`}</article>`)
    .join("");
  return `<h1>Fidelización</h1><p class="ayuda">El beneficio se entrega una sola vez por cliente y por el nivel configurado. Las visitas salen de las órdenes entregadas y el cliente no puede aumentarlas.</p><div class="rejilla">${filas || `<p class="vacio">No hay clientes.</p>`}</div>`;
}

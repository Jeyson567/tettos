export function vistaLobby(config, esc) {
  const url = typeof location !== "undefined" ? `${location.origin}${location.pathname}` : "";
  const resena = config.googleMapsResena
    ? `<a class="btn secundario" href="${esc(config.googleMapsResena)}" target="_blank" rel="noopener">Dejar reseña en Google Maps</a>`
    : `<p class="ayuda">La reseña de Google Maps aparece cuando administración guarda un enlace real del negocio.</p>`;
  return `<article class="tarjeta"><h1>Lobby digital</h1><p>Esta es la dirección del local para un código QR o una etiqueta NFC. El teléfono abre la misma aplicación.</p><p><strong>${esc(url)}</strong></p><p class="ayuda">No hay un lector NFC dentro del sistema. La etiqueta se programa con esta dirección.</p>${resena}</article>`;
}

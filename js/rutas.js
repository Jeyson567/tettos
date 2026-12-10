const raiz = new URL("../", import.meta.url);

export function archivo(ruta) {
  if (!ruta) return "";
  if (/^(https?:|data:|blob:)/i.test(ruta)) return ruta;
  return new URL(String(ruta).replace(/^\/+/, ""), raiz).href;
}

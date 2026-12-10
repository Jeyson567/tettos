import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const raiz = process.cwd();
const prohibido = (ruta) => ruta.split(/[\\/]/).some((parte) => parte === ".git" || parte === "node_modules" || parte === ".tools" || parte === "02_Referencias_Tecnicas" || parte.startsWith(".env"));
const tipos = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".json": "application/json" };
const puerto = Number(process.env.PORT || 5173);

createServer(async (peticion, respuesta) => {
  try {
    const url = new URL(peticion.url, `http://127.0.0.1:${puerto}`);
    let ruta = normalize(join(raiz, decodeURIComponent(url.pathname)));
    if (!ruta.startsWith(raiz) || prohibido(ruta)) {
      respuesta.writeHead(403);
      respuesta.end("Ruta no permitida");
      return;
    }
    if (url.pathname.endsWith("/")) ruta = join(ruta, "index.html");
    const datos = await readFile(ruta);
    respuesta.writeHead(200, { "Content-Type": tipos[extname(ruta)] || "application/octet-stream", "Cache-Control": "no-store" });
    respuesta.end(datos);
  } catch {
    const url = new URL(peticion.url, `http://127.0.0.1:${puerto}`);
    if (extname(url.pathname)) {
      respuesta.writeHead(404);
      respuesta.end("No encontrado");
      return;
    }
    const datos = await readFile(join(raiz, "index.html"));
    respuesta.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    respuesta.end(datos);
  }
}).listen(puerto, "127.0.0.1", () => {
  console.log(`TETTO'S listo en http://127.0.0.1:${puerto}`);
  console.log("Esa dirección usa el proyecto Firebase tettos-carwash. No hace falta Java ni el emulador.");
  console.log("El emulador solo entra si abre http://127.0.0.1:" + puerto + "/?emulador=1 y ya lo inició para una prueba.");
});

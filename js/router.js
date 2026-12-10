export function coincidir(hash, rutas) {
  const ruta = hash || "/";
  const encontrada = rutas.find(([expresion]) => expresion.test(ruta));
  if (!encontrada) return null;
  return { vista: encontrada[1], parametros: ruta.match(encontrada[0]).slice(1) };
}

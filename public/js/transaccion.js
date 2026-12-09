export function limpiar(valor) {
  if (Array.isArray(valor)) return valor.map(limpiar);
  if (valor && typeof valor === "object") {
    const salida = {};
    for (const [clave, dato] of Object.entries(valor)) {
      if (dato !== undefined) salida[clave] = limpiar(dato);
    }
    return salida;
  }
  return valor;
}

export async function correr(db, herramientas, operacion) {
  const { runTransaction, doc } = herramientas;
  try {
    return await runTransaction(db, async (transaccion) => {
      const escrituras = [];
      const tx = {
        async get(ruta) {
          const snap = await transaccion.get(doc(db, ...ruta.split("/")));
          return snap.exists() ? snap.data() : null;
        },
        set(ruta, datos) {
          escrituras.push([ruta, limpiar(datos)]);
        },
      };
      const resultado = await operacion(tx);
      if (!resultado?.ok) {
        const error = new Error(resultado?.mensaje || "No se completó");
        error.resultado = resultado;
        throw error;
      }
      if (!resultado.idempotente) {
        for (const [ruta, datos] of escrituras) transaccion.set(doc(db, ...ruta.split("/")), datos);
      }
      return resultado;
    });
  } catch (error) {
    if (error.resultado) return error.resultado;
    if (error.code === "permission-denied") {
      return { ok: false, codigo: "sin_permiso", mensaje: "El servidor rechazó la operación." };
    }
    if (error.code === "aborted" || error.code === "failed-precondition") {
      return { ok: false, codigo: "conflicto", mensaje: "Otro usuario modificó este registro al mismo tiempo. Intente otra vez." };
    }
    return { ok: false, codigo: "error", mensaje: "No se confirmó la operación. Revise la conexión y el listado antes de reintentar." };
  }
}

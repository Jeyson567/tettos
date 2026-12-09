/** Adaptador en memoria con cola y con control optimista para concurrencia. */

export function crearMemoria(inicial = {}) {
  let docs = structuredClone(inicial);
  const versions = {};
  let cadena = Promise.resolve();

  function aplicar(local, writes) {
    for (const [path, data] of writes) local[path] = structuredClone(data);
  }

  return {
    ver() {
      return structuredClone(docs);
    },
    transaction(fn) {
      const ejecutar = cadena.then(async () => {
        const local = structuredClone(docs);
        const writes = [];
        const tx = {
          async get(path) {
            return local[path] ? structuredClone(local[path]) : null;
          },
          set(path, data) {
            writes.push([path, structuredClone(data)]);
          },
        };
        const resultado = await fn(tx);
        if (resultado?.ok && resultado.idempotente !== true && resultado._escribir !== false) {
          aplicar(local, writes);
          docs = local;
        }
        return resultado;
      });
      cadena = ejecutar.then(() => undefined, () => undefined);
      return ejecutar;
    },
    comenzar() {
      const foto = structuredClone(docs);
      const leidas = new Map();
      const writes = [];
      const marca = { ...versions };
      return {
        async get(path) {
          leidas.set(path, marca[path] || 0);
          return foto[path] ? structuredClone(foto[path]) : null;
        },
        set(path, data) {
          writes.push([path, structuredClone(data)]);
        },
        async commit(resultado) {
          if (!resultado?.ok || resultado.idempotente === true) return resultado;
          for (const [path, version] of leidas) {
            if ((versions[path] || 0) !== version) {
              const error = new Error("conflicto");
              error.codigo = "conflicto";
              throw error;
            }
          }
          for (const [path, data] of writes) {
            docs[path] = data;
            versions[path] = (versions[path] || 0) + 1;
          }
          return resultado;
        },
      };
    },
  };
}

export async function reintentar(memoria, operacion, veces = 5) {
  let ultimo;
  for (let i = 0; i < veces; i += 1) {
    const tx = memoria.comenzar();
    try {
      const resultado = await operacion(tx);
      return await tx.commit(resultado);
    } catch (error) {
      ultimo = error;
      if (error.codigo !== "conflicto") throw error;
    }
  }
  throw ultimo;
}

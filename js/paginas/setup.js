import { preparar, sesion, leer, configuracion, ejecutar, ctx, toast, datosFormulario, esc, firebaseConfig, guardarDoc } from "../sesion.js";
import { enlaceResena, fallo, exito } from "../domain.js";
import * as op from "../operaciones.js";

await preparar();
const config = configuracion();
document.querySelector("#proyecto").textContent = firebaseConfig.projectId;
document.querySelector("#dominio").textContent = location.hostname;

async function probar(nombre, accion) {
  const fila = document.querySelector(`[data-prueba="${nombre}"]`);
  try {
    const texto = await accion();
    fila.textContent = texto;
    fila.dataset.ok = "1";
  } catch (error) {
    fila.textContent = error.message || "Error";
    fila.dataset.ok = "0";
  }
}

await probar("auth", async () => sesion.usuario ? `Sesión activa: ${sesion.usuario.email}` : "Authentication responde. No hay sesión iniciada.");
await probar("firestore", async () => {
  const doc = await leer("config/negocio");
  return doc ? "Firestore conectado. La configuración del negocio existe." : "Firestore conectado. La configuración del negocio todavía no existe.";
});
await probar("storage", async () => {
  const { getMetadata, ref } = await import("firebase/storage");
  const { almacenamiento } = await import("../sesion.js");
  try {
    await getMetadata(ref(almacenamiento, "sistema/conexion.jpg"));
    return "Storage conectado.";
  } catch (error) {
    if (error.code === "storage/object-not-found" || error.code === "storage/unauthorized") return "Storage conectado. Las reglas responden.";
    throw error;
  }
});

const colecciones = ["config/negocio", "tarifas/vigentes", "contadores/ordenes", "sistema/arranque"];
const resumen = document.querySelector("#colecciones");
for (const ruta of colecciones) {
  let texto = "No se pudo leer";
  try {
    const doc = await leer(ruta);
    texto = doc ? "Existe" : "Pendiente";
  } catch (error) {
    texto = error.code === "permission-denied" ? "Protegido: hace falta el rol correcto" : error.message;
  }
  resumen.insertAdjacentHTML("beforeend", `<tr><td>${esc(ruta)}</td><td>${esc(texto)}</td></tr>`);
}

const formulario = document.querySelector("#negocio");
formulario.nombre.value = config.nombre;
formulario.direccion.value = config.direccion;
formulario.telefono.value = config.telefono;
formulario.whatsapp.value = config.whatsapp;
formulario.capacidad.value = config.capacidadSimultanea;
formulario.apertura.value = config.horaApertura;
formulario.cierre.value = config.horaCierre;
formulario.resena.value = config.googleMapsResena || "";
formulario.hidden = !(sesion.perfil?.role === "administrador");
document.querySelector("#solo-admin").hidden = sesion.perfil?.role === "administrador";

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (!formulario.confirmar.checked) return toast("Confirme que desea guardar sobre la configuración actual.", "error");
  const datos = datosFormulario(formulario);
  const resultado = await ejecutar((tx) => op.guardarConfiguracion(tx, {
    ...ctx(),
    config: {
      ...config,
      nombre: datos.nombre,
      direccion: datos.direccion,
      telefono: datos.telefono,
      whatsapp: datos.whatsapp,
      capacidadSimultanea: Number(datos.capacidad),
      horaApertura: datos.apertura,
      horaCierre: datos.cierre,
      googleMapsResena: datos.resena,
      diasAbiertos: config.diasAbiertos || [0, 1, 2, 3, 4, 5, 6],
    },
  }));
  if (!resultado.ok) toast(resultado.mensaje, "error");
  else { toast("Configuración guardada"); document.querySelector("#listo").hidden = false; }
});

const activar = document.querySelector("#activar");
activar.addEventListener("click", async () => {
  if (!sesion.usuario) return toast("Primero cree la cuenta de cliente e inicie sesión.", "error");
  const resultado = await ejecutar(async (tx) => {
    const usuario = await tx.get(`usuarios/${sesion.usuario.uid}`);
    const arranque = await tx.get("sistema/arranque");
    if (!usuario || usuario.role !== "cliente") return fallo("sin_permiso");
    if (!arranque || arranque.consumido !== false || arranque.email !== sesion.usuario.email) return fallo("sin_permiso");
    tx.set(`usuarios/${sesion.usuario.uid}`, { ...usuario, role: "administrador" });
    tx.set("sistema/arranque", { ...arranque, consumido: true, adminUid: sesion.usuario.uid });
    return exito();
  });
  if (!resultado.ok) toast("No se activó. El documento sistema/arranque debe existir, no estar usado y coincidir con este correo.", "error");
  else { toast("Administrador activado"); location.href = "admin/dashboard.html"; }
});
void enlaceResena;
void guardarDoc;

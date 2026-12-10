import { initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, setDoc, collection, query, where, limit } from "firebase/firestore";
import { getStorage, connectStorageEmulator, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { firebaseConfig } from "./firebase-config.js";
import { correr } from "./transaccion.js";
import { CONFIG_INICIAL, puede, esPersonal, formatoQuetzales, fechaGuatemala } from "./domain.js";

const aplicacion = initializeApp(firebaseConfig);
export const auth = getAuth(aplicacion);
export const db = getFirestore(aplicacion);
export const almacenamiento = getStorage(aplicacion);
export const usarEmulador = new URLSearchParams(location.search).get("emulador") === "1";
if (usarEmulador) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectStorageEmulator(almacenamiento, "127.0.0.1", 9199);
}
const herramientas = {
  runTransaction: (await import("firebase/firestore")).runTransaction,
  doc: (await import("firebase/firestore")).doc,
};

export const sesion = { usuario: null, perfil: null, config: null, listo: false };
export { firebaseConfig, CONFIG_INICIAL, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut };

export function enAdmin() {
  return location.pathname.replace(/\\/g, "/").includes("/admin/");
}
export function raiz() {
  return enAdmin() ? "../" : "";
}
export function esc(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
export function dinero(centavos) {
  return esc(formatoQuetzales(centavos || 0));
}
export function rol() {
  return sesion.perfil?.role || "";
}
export function esDelPersonal() {
  return esPersonal(rol());
}
export function permitido(accion) {
  return puede(rol(), accion);
}
export function hoy() {
  return fechaGuatemala(new Date());
}
export function configuracion() {
  return sesion.config || CONFIG_INICIAL;
}
export function ctx() {
  return { uid: sesion.usuario?.uid, rol: rol(), nombre: sesion.perfil?.nombre || "Personal", ahora: new Date() };
}
export function centavos(valor) {
  return Math.round(Number(valor) * 100);
}
export function datosFormulario(formulario) {
  return Object.fromEntries(new FormData(formulario).entries());
}

export async function leer(ruta) {
  const snap = await getDoc(doc(db, ...ruta.split("/")));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}
export async function lista(nombre, filtros = []) {
  const snap = await getDocs(query(collection(db, nombre), ...filtros.map(([c, o, v]) => where(c, o, v)), limit(100)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
export async function guardarDoc(ruta, datos) {
  await setDoc(doc(db, ...ruta.split("/")), datos);
}
export async function ejecutar(operacion) {
  if (!navigator.onLine) return { ok: false, codigo: "sin_conexion", mensaje: "No hay conexión. No se envió la operación." };
  return correr(db, herramientas, operacion);
}

export function toast(mensaje, tipo = "ok") {
  document.querySelector(".aviso")?.remove();
  const nodo = document.createElement("div");
  nodo.className = "aviso";
  nodo.setAttribute("role", "status");
  nodo.textContent = mensaje;
  if (tipo === "error") nodo.dataset.tipo = "error";
  document.body.appendChild(nodo);
  setTimeout(() => nodo.remove(), 4800);
}
export function mensajeAuth(error) {
  const mapa = {
    "auth/invalid-credential": "Correo o contraseña incorrectos.",
    "auth/email-already-in-use": "Ese correo ya tiene cuenta.",
    "auth/weak-password": "La contraseña debe tener al menos 8 caracteres.",
    "auth/invalid-email": "El correo no es válido.",
    "auth/unauthorized-domain": "Este dominio no está autorizado en Firebase Authentication.",
  };
  return mapa[error?.code] || error?.message || "No se pudo completar.";
}

let espera = null;
export function preparar() {
  if (sesion.listo) return Promise.resolve(sesion);
  if (!espera) {
    espera = new Promise((resolver) => {
      onAuthStateChanged(auth, async (usuario) => {
        sesion.usuario = usuario;
        try {
          sesion.config = await leer("config/negocio");
          sesion.perfil = usuario ? await leer(`usuarios/${usuario.uid}`) : null;
        } catch (error) {
          console.error(error);
        }
        sesion.listo = true;
        pintarSesion();
        resolver(sesion);
      });
    });
  }
  return espera;
}

export function pintarSesion() {
  const dentro = Boolean(sesion.usuario);
  const staff = esDelPersonal();
  document.querySelectorAll("[data-visita]").forEach((nodo) => {
    const modo = nodo.dataset.visita;
    const visible = modo === "siempre" || (modo === "fuera" && !dentro) || (modo === "dentro" && dentro) || (modo === "cliente" && rol() === "cliente") || (modo === "personal" && staff);
    nodo.hidden = !visible;
  });
  document.querySelectorAll("[data-sesion='nombre']").forEach((nodo) => {
    nodo.textContent = sesion.perfil?.nombre || sesion.usuario?.email || "Invitado";
  });
  document.querySelectorAll("[data-sesion='rol']").forEach((nodo) => {
    nodo.textContent = rol() || "sin sesión";
  });
  document.querySelectorAll("[data-permiso]").forEach((nodo) => {
    nodo.hidden = !permitido(nodo.dataset.permiso);
  });
  const archivo = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll("a[href]").forEach((enlace) => {
    const destino = enlace.getAttribute("href").split("?")[0].split("/").pop();
    if (destino === archivo) enlace.setAttribute("aria-current", "page");
  });
  document.body.classList.remove("espera");
}

function destinoSeguro(valor) {
  if (!valor || /:|\\|^\//.test(valor)) return null;
  return valor;
}

export async function exigirCliente() {
  await preparar();
  if (sesion.usuario && rol() === "cliente") return true;
  if (sesion.usuario && esDelPersonal()) {
    location.replace(`${raiz()}admin/dashboard.html`);
    return false;
  }
  const pagina = `${location.pathname.split("/").pop() || "index.html"}${location.search}`;
  location.replace(`${raiz()}login.html?siguiente=${encodeURIComponent(pagina)}`);
  return false;
}

export async function exigirPersonal(accion) {
  await preparar();
  if (!sesion.usuario || !esDelPersonal()) {
    location.replace(`${raiz()}index.html`);
    return false;
  }
  if (accion && !permitido(accion)) {
    const zona = document.querySelector("[data-modulo]");
    if (zona) zona.innerHTML = `<p class="error">Su rol no tiene permiso para este módulo. Firestore también rechaza la operación.</p>`;
    return false;
  }
  return true;
}

export async function subirImagen(ruta, archivo) {
  if (!archivo.type.startsWith("image/")) throw new Error("Solo se aceptan imágenes.");
  const imagen = await createImageBitmap(archivo);
  const escala = Math.min(1, 1600 / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext("2d").drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  const blob = await new Promise((resolver) => lienzo.toBlob(resolver, "image/jpeg", 0.82));
  if (!blob || blob.size > 4.5 * 1024 * 1024) throw new Error("La fotografía supera el tamaño permitido.");
  const referencia = ref(almacenamiento, ruta);
  await uploadBytes(referencia, blob, { contentType: "image/jpeg" });
  const url = await getDownloadURL(referencia);
  return { ruta, url };
}

document.addEventListener("click", async (evento) => {
  const boton = evento.target.closest("[data-salir]");
  if (!boton) return;
  await signOut(auth);
  location.href = `${raiz()}login.html`;
});

export function siguienteTrasEntrar() {
  const pedido = destinoSeguro(new URLSearchParams(location.search).get("siguiente"));
  if (esDelPersonal()) return pedido && pedido.startsWith("admin/") ? pedido : "admin/dashboard.html";
  if (pedido && !pedido.startsWith("admin/")) return pedido;
  return "mi-cuenta.html";
}

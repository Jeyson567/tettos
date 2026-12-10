// Pantallas en este archivo: inicio, servicios, entrar, registro, vehiculos,
// reservar, reservas, seguimiento, historial, evaluar, cotizar, cuenta,
// tablero, reservas del local, espacios, ordenes, caja, catalogo, promociones,
// clientes, personal, configuracion, auditoria. La lógica de cupo y dinero
// está en domain.js y operaciones.js. Las reglas de Firestore son la autoridad.
import { initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, setDoc, collection, query, where, limit, updateDoc } from "firebase/firestore";
import { getStorage, connectStorageEmulator, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { firebaseConfig } from "./firebase-config.js";
import { correr } from "./transaccion.js";
import { SERVICIOS_INICIALES } from "./servicios/catalogo.js";
import {
  CONFIG_INICIAL, etiquetaEstado, formatoQuetzales, puede, esPersonal, disponibilidadDelDia, agendaVacia,
  estadoVisible, progresoOrden, minutosTranscurridos, numeroOrden, enlaceWhatsapp, fechaGuatemala,
  esClienteFrecuente, recordatorioPendiente, TIPOS_VEHICULO, puedeTransicionar,
} from "./domain.js";
import * as op from "./operaciones.js";
import { archivo } from "./rutas.js";
import { coincidir } from "./router.js";
import { destinoSegunRol } from "./auth.js";
import { ACCESOS } from "./admin/accesos.js";
import { vistaLobby } from "./clientes/lobby.js";
import { vistaGastos } from "./gastos/vista.js";
import { vistaInventario } from "./inventario/vista.js";
import { vistaFidelizacion } from "./fidelizacion/vista.js";
import { vistaReportes } from "./reportes/vista.js";
import { vistaPagos } from "./pagos/vista.js";
import { vistaEmpleados } from "./empleados/vista.js";

const aplicacion = initializeApp(firebaseConfig);
const auth = getAuth(aplicacion);
const db = getFirestore(aplicacion);
const almacenamiento = getStorage(aplicacion);
const usarEmulador = new URLSearchParams(location.search).get("emulador") === "1";
if (usarEmulador) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectStorageEmulator(almacenamiento, "127.0.0.1", 9199);
}
const fb = { runTransaction: (await import("firebase/firestore")).runTransaction, doc: (await import("firebase/firestore")).doc };
const estado = { usuario: null, perfil: null, config: null, listo: false };
const borrador = { paso: 1, servicios: [], reservaId: crypto.randomUUID(), clavePago: crypto.randomUUID() };
let reloj = null;

const esc = (valor) => String(valor ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dinero = (centavos) => esc(formatoQuetzales(centavos));
const rol = () => estado.perfil?.role || "";
const hoy = () => fechaGuatemala(new Date());
function toast(mensaje, tipo = "ok") {
  document.querySelector(".aviso")?.remove();
  const nodo = document.createElement("div");
  nodo.className = "aviso";
  nodo.setAttribute("role", "status");
  nodo.textContent = mensaje;
  if (tipo === "error") nodo.style.background = "#8f2430";
  document.body.appendChild(nodo);
  setTimeout(() => nodo.remove(), 4800);
}
function referencia(ruta) { return doc(db, ...ruta.split("/")); }
async function leer(ruta) {
  const snap = await getDoc(referencia(ruta));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}
async function lista(nombre, filtros = []) {
  const snap = await getDocs(query(collection(db, nombre), ...filtros.map(([c, o, v]) => where(c, o, v)), limit(100)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
async function ejecutar(fn) {
  if (!navigator.onLine) return { ok: false, codigo: "sin_conexion", mensaje: "No hay conexión. No se envió la operación." };
  return correr(db, fb, fn);
}
function ctx() {
  return { uid: estado.usuario?.uid, rol: rol(), nombre: estado.perfil?.nombre || "Personal", ahora: new Date() };
}

function nav() {
  const personal = esPersonal(rol());
  const items = personal
    ? [["/panel", "Tablero"], ["/panel/reservas", "Reservas"], ["/panel/espacios", "Espacios"], ["/panel/ordenes", "Órdenes"], ["/panel/mas", "Más"]]
    : [["/", "Inicio"], ["/servicios", "Servicios"], ["/reservar", "Reservar"], ["/reservas", "Reservas"], [estado.usuario ? "/cuenta" : "/entrar", estado.usuario ? "Cuenta" : "Entrar"]];
  const actual = location.hash.replace("#", "") || "/";
  const enlace = ([href, texto]) => `<a class="${actual === href ? "activa" : ""}" href="#${href}">${texto}</a>`;
  return { escritorio: items.map(enlace).join(""), abajo: items.map(enlace).join("") };
}
function marco(contenido) {
  const menu = nav();
  const config = estado.config || CONFIG_INICIAL;
  return `<header class="barra"><a class="marca" href="#/"><img src="${esc(archivo("assets/logos/logo.jpg"))}" alt="Logo de TETTO'S Car Wash 2.0"><div><strong>TETTO'S</strong><span>Car Wash 2.0 · Poptún</span></div></a><nav class="menu-escritorio">${menu.escritorio}</nav></header><main id="contenido" class="pagina">${usarEmulador ? `<p class="nota">Modo de prueba: estos datos están en el emulador del desarrollador, no en el negocio.</p>` : ""}${!estado.config ? `<p class="nota">La configuración todavía no está guardada en el servidor. Horario de referencia: ${esc(config.horaApertura)} a ${esc(config.horaCierre)}.</p>` : ""}<div>${contenido}</div></main><nav class="abajo">${menu.abajo}</nav>`;
}
function pintar(contenido, despues) {
  document.querySelector("#app").innerHTML = marco(contenido);
  despues?.();
}
function tarjetaServicio(servicio) {
  const precio = servicio.precioDesde ? `Desde ${formatoQuetzales(servicio.precioCentavos)}` : servicio.precioCentavos == null ? "Precio por cotizar" : formatoQuetzales(servicio.precioCentavos);
  return `<article class="servicio-card"><a href="#/servicios/${esc(servicio.id)}"><img src="${esc(archivo(servicio.imagen))}" alt="${esc(servicio.imagenAlt || servicio.nombre)}" loading="lazy" width="800" height="1000"></a><h2>${esc(servicio.nombre)}</h2><p>${esc(servicio.resumen)}</p><p class="precio">${esc(precio)}</p><p class="ayuda">Duración estimada: ${esc(servicio.duracionMinutos)} min</p></article>`;
}

async function inicio() {
  const servicios = (await lista("servicios", [["activo", "==", true]])).sort((a, b) => a.orden - b.orden);
  const config = estado.config || CONFIG_INICIAL;
  const promos = await lista("promociones", [["activo", "==", true]]).catch(() => []);
  pintar(`<section class="hero"><p class="lugar">Poptún, Petén</p><h1>Lavado automotriz con cupo real y seguimiento de su vehículo</h1><p>Atención de ${esc(config.horaApertura)} a ${esc(config.horaCierre)}. Capacidad: ${esc(config.capacidadSimultanea)} vehículos al mismo tiempo. Las solicitudes no quedan confirmadas hasta que el local las apruebe.</p><div class="fila separa"><a class="btn" href="#/reservar">Solicitar servicio</a><a class="btn secundario" href="#/lobby">Lobby, QR y NFC</a><a class="btn whatsapp" href="${esc(enlaceWhatsapp(config.whatsapp, "Hola, quiero información de TETTO'S Car Wash 2.0"))}" target="_blank" rel="noopener">WhatsApp ${esc(config.telefono)}</a>${config.googleMapsResena ? `<a class="btn secundario" href="${esc(config.googleMapsResena)}" target="_blank" rel="noopener">Reseña en Google Maps</a>` : ""}</div></section><div class="rejilla rejilla-2"><section class="tarjeta"><h2>Establecimiento</h2><p>${esc(config.direccion)}</p><p>Pagos presenciales. No hay cobro en línea.</p><p>Zona horaria: Guatemala. Moneda: quetzales.</p></section><section class="tarjeta"><h2>Promociones</h2>${promos.length ? promos.map((p) => `<p><strong>${esc(p.nombre)}</strong><br>${esc(p.descripcion || "")}</p>`).join("") : `<p class="vacio">No hay promociones activas.</p>`}</section></div><h2 class="mt-6">Servicios</h2><div class="rejilla rejilla-servicios">${servicios.length ? servicios.slice(0, 4).map(tarjetaServicio).join("") : `<p class="vacio">El catálogo aún no está cargado.</p>`}<p><a href="#/servicios">Ver todo el catálogo</a></p>`);
}
async function servicios() {
  const items = (await lista("servicios", [["activo", "==", true]])).sort((a, b) => a.orden - b.orden);
  pintar(`<h1>Catálogo</h1><div class="rejilla rejilla-servicios">${items.map(tarjetaServicio).join("") || `<p class="vacio">No hay servicios activos.</p>`}</div>`);
}
async function servicio(id) {
  const item = await leer(`servicios/${id}`);
  if (!item || item.activo === false) return pintar(`<p class="vacio">Ese servicio no está disponible.</p>`);
  pintar(`<article class="detalle tarjeta"><img src="${esc(archivo(item.imagen))}" alt="${esc(item.imagenAlt || item.nombre)}"><h1>${esc(item.nombre)}</h1><p>${esc(item.descripcion)}</p><ul>${(item.incluye || []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul>${item.recomendaciones ? `<p><strong>Recomendación.</strong> ${esc(item.recomendaciones)}</p>` : ""}${item.precauciones ? `<p class="nota">${esc(item.precauciones)}</p>` : ""}<p>Duración estimada: ${esc(item.duracionMinutos)} minutos. ${item.precioCentavos == null ? "El precio se confirma en el local." : item.precioDesde ? `Precio publicado desde ${dinero(item.precioCentavos)}.` : `Precio publicado ${dinero(item.precioCentavos)}.`}</p><a class="btn" href="#/reservar">Solicitar</a></article>`);
}
function formularioAcceso(registro = false) {
  const practica = usarEmulador ? `<div class="fila"><button class="btn secundario" type="button" data-accion="practica" data-correo="admin@tettos.test">Práctica: administrador</button><button class="btn secundario" type="button" data-accion="practica" data-correo="cliente@tettos.test">Práctica: cliente</button></div><p class="ayuda">Esas cuentas solo existen en el emulador de prueba.</p>` : "";
  return `<form class="tarjeta" data-form="${registro ? "registro" : "entrar"}"><h1>${registro ? "Crear cuenta" : "Entrar"}</h1><label class="campo"><span>Correo</span><input name="email" type="email" required autocomplete="username"></label>${registro ? `<label class="campo"><span>Nombre</span><input name="nombre" required maxlength="80"></label><label class="campo"><span>Teléfono</span><input name="telefono" inputmode="tel" maxlength="15"></label>` : ""}<label class="campo"><span>Contraseña</span><input name="password" type="password" required minlength="8" autocomplete="${registro ? "new-password" : "current-password"}"></label><button class="btn" type="submit">${registro ? "Registrarme" : "Entrar"}</button>${practica}<p><a href="#${registro ? "/entrar" : "/registro"}">${registro ? "Ya tengo cuenta" : "Crear cuenta de cliente"}</a></p></form>`;
}
function destinoTrasEntrar() {
  return destinoSegunRol(rol());
}
async function entrar() {
  if (estado.usuario && estado.perfil) return location.hash = destinoTrasEntrar();
  pintar(formularioAcceso(false));
}
async function registro() {
  if (estado.usuario && estado.perfil) return location.hash = destinoTrasEntrar();
  pintar(formularioAcceso(true));
}
async function vehiculos() {
  if (!estado.usuario) return location.hash = "#/entrar";
  const items = await lista("vehiculos", [["ownerUid", "==", estado.usuario.uid]]);
  pintar(`<h1>Mis vehículos</h1><div class="rejilla">${items.filter((v) => v.activo !== false).map((v) => `<article class="tarjeta"><h2>${esc(v.marca)} ${esc(v.modelo)}</h2><p>${esc(TIPOS_VEHICULO.find((t) => t.id === v.tipo)?.nombre || v.tipo)} · ${esc(v.anio)} · ${esc(v.color)}${v.placa ? ` · ${esc(v.placa)}` : ""}</p></article>`).join("") || `<p class="vacio">Todavía no registra un vehículo.</p>`}</div><form class="tarjeta separa" data-form="vehiculo"><h2>Registrar vehículo</h2><label class="campo"><span>Marca</span><input name="marca" required></label><label class="campo"><span>Modelo</span><input name="modelo" required></label><label class="campo"><span>Año</span><input name="anio" type="number" required min="1970" max="2027"></label><label class="campo"><span>Tipo</span><select name="tipo">${TIPOS_VEHICULO.map((t) => `<option value="${t.id}">${esc(t.nombre)}</option>`).join("")}</select></label><label class="campo"><span>Color</span><input name="color" required></label><label class="campo"><span>Placa, opcional</span><input name="placa" maxlength="12"></label><label class="campo"><span>Fotografía, opcional</span><input name="foto" type="file" accept="image/*"></label><button class="btn" type="submit">Guardar vehículo</button></form>`);
}
async function reservar() {
  if (!estado.usuario) return location.hash = "#/entrar";
  const autos = (await lista("vehiculos", [["ownerUid", "==", estado.usuario.uid]])).filter((v) => v.activo !== false);
  const servicios = (await lista("servicios", [["activo", "==", true]])).sort((a, b) => a.orden - b.orden);
  if (!autos.length) return pintar(`<p class="vacio">Primero registre un vehículo.</p><a class="btn" href="#/vehiculos">Registrar vehículo</a>`);
  const auto = autos.find((v) => v.id === borrador.vehiculoId) || autos[0];
  borrador.vehiculoId = auto.id;
  const agenda = await leer(`agenda/${borrador.fecha || hoy()}`) ;
  const config = estado.config || CONFIG_INICIAL;
  const duracion = servicios.filter((s) => borrador.servicios.includes(s.id)).reduce((t, s) => t + s.duracionMinutos, 0) || 30;
  const fecha = borrador.fecha || hoy();
  const horas = estado.config ? disponibilidadDelDia({ agenda: agenda || agendaVacia(fecha), config, duracionMinutos: duracion, fecha, ahora: new Date() }) : [];
  pintar(`<h1>Solicitar servicio</h1><div class="pasos">${[1, 2, 3].map((n) => `<i class="${borrador.paso >= n ? "activa" : ""}"></i>`).join("")}</div><form class="tarjeta" data-form="reserva"><label class="campo"><span>Vehículo</span><select name="vehiculoId">${autos.map((v) => `<option value="${esc(v.id)}" ${v.id === auto.id ? "selected" : ""}>${esc(v.marca)} ${esc(v.modelo)} ${esc(v.anio)}</option>`).join("")}</select></label><fieldset><legend>Servicios</legend>${servicios.map((s) => `<label class="check"><input type="checkbox" name="servicio" value="${esc(s.id)}" ${borrador.servicios.includes(s.id) ? "checked" : ""}><span>${esc(s.nombre)} · ${s.precioCentavos == null ? "por cotizar" : s.precioDesde ? `desde ${dinero(s.precioCentavos)}` : dinero(s.precioCentavos)} · ${esc(s.duracionMinutos)} min</span></label>`).join("")}</fieldset><label class="campo"><span>Fecha</span><input name="fecha" type="date" required value="${esc(fecha)}" min="${esc(hoy())}"></label><div class="horario">${horas.map((h) => `<button type="button" data-accion="hora" data-hora="${esc(h.hora)}" ${h.disponible ? "" : "disabled"} class="${borrador.hora === h.hora ? "elegida" : ""}">${esc(h.hora)}${h.motivo === "hora_pasada" ? " pasada" : h.disponible ? "" : " lleno"}</button>`).join("") || `<p class="vacio">Elija una fecha con el local ya configurado.</p>`}</div><label class="campo"><span>Cupón, opcional</span><input name="cupon" value="${esc(borrador.cupon || "")}" maxlength="30"></label><label class="campo"><span>Observaciones</span><textarea name="observaciones" maxlength="500">${esc(borrador.observaciones || "")}</textarea></label><button class="btn" type="submit">Enviar solicitud</button><p class="ayuda">Enviar la solicitud no confirma la reserva. El local debe aprobarla si hay cupo.</p></form>`, () => {
    document.querySelector("[name=vehiculoId]").addEventListener("change", (e) => { borrador.vehiculoId = e.target.value; reservar(); });
    document.querySelector("[name=fecha]").addEventListener("change", (e) => { borrador.fecha = e.target.value; reservar(); });
  });
}
async function reservasCliente() {
  if (!estado.usuario) return location.hash = "#/entrar";
  const items = (await lista("reservas", [["clienteUid", "==", estado.usuario.uid]])).sort((a, b) => (b.creadaEn || "").localeCompare(a.creadaEn || ""));
  pintar(`<h1>Mis solicitudes y reservas</h1><div class="rejilla">${items.map((r) => `<article class="tarjeta"><a href="#/reservas/${esc(r.id)}"><strong>${esc(r.fecha)} ${esc(r.hora)}</strong></a><p>${esc(r.vehiculoResumen)}</p><p class="estado ${esc(r.estado)}">${esc(etiquetaEstado(estadoVisible(r)))}</p><p>${r.totalCentavos == null ? "Precio por confirmar" : dinero(r.totalCentavos)}</p></article>`).join("") || `<p class="vacio">No tiene solicitudes.</p>`}</div>`);
}
async function seguimiento(id) {
  const reserva = await leer(`reservas/${id}`);
  if (!reserva || (rol() === "cliente" && reserva.clienteUid !== estado.usuario?.uid)) return pintar(`<p class="vacio">No se encontró esa solicitud.</p>`);
  const orden = reserva.ordenId ? await leer(`ordenes/${reserva.ordenId}`) : null;
  const visible = estadoVisible(reserva, orden);
  const eventos = await lista("eventos", [["clienteUid", "==", reserva.clienteUid]]);
  pintar(`<article class="tarjeta"><h1>${esc(etiquetaEstado(visible))}</h1><p>${esc(reserva.vehiculoResumen)}</p><p>${esc(reserva.fecha)} a las ${esc(reserva.hora)}</p><ul>${(reserva.servicios || []).map((s) => `<li>${esc(s.nombre)} · ${s.precioCentavos == null ? "por confirmar" : dinero(s.precioCentavos)}</li>`).join("")}</ul><p>Total: ${reserva.totalCentavos == null ? "por confirmar" : dinero(reserva.totalCentavos)}</p>${orden ? `<p>Orden ${esc(numeroOrden(orden.numero))}. Pago: ${esc(etiquetaEstado(orden.estadoPago))}. Saldo: ${dinero(orden.saldoCentavos)}</p><div class="progreso"><i style="width:${progresoOrden(orden.estado)}%"></i></div>` : ""}<h2>Historial</h2><ul>${eventos.map((e) => `<li>${esc(e.resumen)}</li>`).join("") || "<li>Sin eventos adicionales.</li>"}</ul>${reserva.estado === "pendiente_aprobacion" || reserva.estado === "aprobada" ? `<button class="btn peligro" data-accion="cancelar-reserva" data-id="${esc(reserva.id)}">Cancelar solicitud</button>` : ""}${orden?.estado === "entregado" ? `<a href="#/evaluar/${esc(orden.id)}">Evaluar servicio</a>` : ""}</article>`);
}
async function historial() {
  if (!estado.usuario) return location.hash = "#/entrar";
  const ordenes = (await lista("ordenes", [["clienteUid", "==", estado.usuario.uid]])).filter((o) => ["entregado", "cancelada"].includes(o.estado));
  const aviso = recordatorioPendiente(estado.perfil?.ultimaEntregaEn, estado.config || CONFIG_INICIAL);
  pintar(`<h1>Historial</h1>${esClienteFrecuente(estado.perfil?.serviciosEntregados, estado.config || CONFIG_INICIAL) ? `<p class="estado pagado">Cliente frecuente</p>` : ""}${aviso ? `<p class="nota">Ya pasó el plazo configurado desde su último servicio. Puede escribir al local; el sistema no envía WhatsApp por su cuenta.</p><a class="btn whatsapp" target="_blank" rel="noopener" href="${esc(enlaceWhatsapp(estado.config?.whatsapp, "Hola, quiero agendar un nuevo servicio en TETTO'S"))}">Abrir WhatsApp</a>` : ""}<div class="rejilla">${ordenes.map((o) => `<article class="tarjeta"><h2>${esc(numeroOrden(o.numero))}</h2><p>${esc(o.fechaGuatemala)} · ${esc(etiquetaEstado(o.estado))}</p><p>${esc(o.vehiculoResumen)}</p><p>${dinero(o.totalCentavos)} · ${esc(etiquetaEstado(o.estadoPago))}</p></article>`).join("") || `<p class="vacio">Cuando entreguen un vehículo, aparecerá aquí.</p>`}</div>`);
}
async function evaluar(id) {
  const orden = await leer(`ordenes/${id}`);
  let previa = null;
  try { previa = await leer(`evaluaciones/${id}`); } catch { previa = null; }
  if (!orden || orden.clienteUid !== estado.usuario?.uid) return pintar(`<p class="vacio">No puede evaluar esta orden.</p>`);
  if (previa) return pintar(`<p class="nota">Esta orden ya fue evaluada.</p>`);
  pintar(`<form class="tarjeta" data-form="evaluacion" data-id="${esc(id)}"><h1>Evaluar ${esc(numeroOrden(orden.numero))}</h1><label class="campo"><span>Atención, del 1 al 5</span><input name="atencion" type="number" min="1" max="5" required></label><label class="campo"><span>Servicio, del 1 al 5</span><input name="servicio" type="number" min="1" max="5" required></label><label class="campo"><span>Comentario</span><textarea name="comentario" maxlength="1000"></textarea></label><label class="campo"><span>Inconveniente, si hubo</span><textarea name="inconveniente" maxlength="500"></textarea></label><button class="btn">Enviar evaluación</button></form>`);
}
async function cotizar() {
  if (!estado.usuario) return location.hash = "#/entrar";
  const autos = await lista("vehiculos", [["ownerUid", "==", estado.usuario.uid]]);
  const servicios = await lista("servicios", [["activo", "==", true]]);
  pintar(`<form class="tarjeta" data-form="cotizacion"><h1>Pedir cotización</h1><label class="campo"><span>Vehículo</span><select name="vehiculoId">${autos.map((v) => `<option value="${esc(v.id)}">${esc(v.marca)} ${esc(v.modelo)}</option>`).join("")}</select></label>${servicios.map((s) => `<label class="check"><input type="checkbox" name="servicio" value="${esc(s.id)}"><span>${esc(s.nombre)}</span></label>`).join("")}<label class="campo"><span>Detalle</span><textarea name="observacion"></textarea></label><button class="btn">Enviar cotización</button></form>`);
}
async function cuenta() {
  if (!estado.usuario) return location.hash = "#/entrar";
  const notas = await lista("notificaciones", [["destinatarioUid", "==", estado.usuario.uid]]);
  pintar(`<h1>${esc(estado.perfil?.nombre || "Cuenta")}</h1><p>${esc(estado.usuario.email)}</p><p>Visitas entregadas: ${esc(estado.perfil?.serviciosEntregados || 0)}. Cliente frecuente desde ${esc((estado.config || CONFIG_INICIAL).visitasParaFrecuente)} visitas.</p><div class="fila"><a class="btn secundario" href="#/vehiculos">Vehículos</a><a class="btn secundario" href="#/historial">Historial</a><a class="btn secundario" href="#/cotizar">Cotizar</a><button class="btn peligro" data-accion="salir">Cerrar sesión</button></div><h2>Avisos</h2>${notas.map((n) => `<article class="tarjeta"><strong>${esc(n.titulo)}</strong><p>${esc(n.cuerpo)}</p>${n.leida ? "" : `<button data-accion="leer" data-id="${esc(n.id)}">Marcar leído</button>`}</article>`).join("") || `<p class="vacio">No tiene avisos.</p>`}<p class="nota">Los avisos son internos. WhatsApp Business no está conectado.</p>`);
}

async function tablero() {
  if (!esPersonal(rol())) return location.hash = "#/";
  const espacios = [];
  for (let n = 1; n <= (estado.config?.capacidadSimultanea || 4); n += 1) {
    const espacio = await leer(`espacios/${n}`);
    if (espacio) espacios.push(espacio);
  }
  const pendientes = await lista("reservas", [["estado", "==", "pendiente_aprobacion"]]);
  const activas = await lista("ordenes", [["estado", "in", ["recibida", "en_inspeccion", "en_proceso", "en_revision_final", "listo_para_entregar"]]]);
  const hoyOrdenes = await lista("ordenes", [["fechaGuatemala", "==", hoy()]]);
  let dia = null; let mes = null; let vendidos = [];
  if (puede(rol(), "ingresos.ver")) {
    dia = await leer(`metricas_diarias/${hoy()}`);
    mes = await leer(`metricas_mensuales/${hoy().slice(0, 7)}`);
    vendidos = await lista("metricas_servicios");
  }
  const avisos = (await lista("notificaciones", [["destinatarioUid", "==", "personal"]])).filter((n) => n.leida !== true);
  const indicadores = {
    dentro: espacios.filter((e) => e.estado !== "disponible").length,
    libres: espacios.filter((e) => e.estado === "disponible").length,
    pendientes: pendientes.length,
    activas: activas.length,
    listas: activas.filter((o) => o.estado === "listo_para_entregar").length,
    finalizadas: hoyOrdenes.filter((o) => o.estado === "entregado").length,
  };
  pintar(`<h1>Operación de hoy</h1><div class="kpis"><article class="tarjeta kpi"><strong>${indicadores.dentro}</strong><span>Espacios no disponibles</span></article><article class="tarjeta kpi"><strong>${indicadores.libres}</strong><span>Espacios libres</span></article><article class="tarjeta kpi"><strong>${indicadores.pendientes}</strong><span>Solicitudes pendientes</span></article><article class="tarjeta kpi"><strong>${indicadores.listas}</strong><span>Listos para entregar</span></article></div>${puede(rol(), "ingresos.ver") ? `<div class="kpis separa"><article class="tarjeta kpi"><strong>${dinero(dia?.ingresosCentavos || 0)}</strong><span>Ingresos registrados hoy</span></article><article class="tarjeta kpi"><strong>${dinero(mes?.ingresosCentavos || 0)}</strong><span>Ingresos del mes</span></article><article class="tarjeta kpi"><strong>${esc(mes?.cancelaciones || 0)}</strong><span>Cancelaciones del mes</span></article><article class="tarjeta kpi"><strong>${mes?.entregas ? dinero(Math.round((mes.ingresosCentavos || 0) / mes.entregas)) : "Q0.00"}</strong><span>Promedio por entrega del mes</span></article></div><h2>Servicios entregados</h2>${vendidos.sort((a, b) => b.cantidad - a.cantidad).map((s) => `<p>${esc(s.nombre)}: ${esc(s.cantidad)}</p>`).join("") || `<p class="vacio">Aún no hay entregas contabilizadas.</p>`}` : `<p class="nota">Los ingresos los ven administración y caja.</p>`}<p class="ayuda">Estas cifras salen de Firestore. Si no hay movimientos, se muestran en cero.</p><h2>Avisos del local</h2>${avisos.map((n) => `<article class="tarjeta"><strong>${esc(n.titulo)}</strong><p>${esc(n.cuerpo)}</p><button data-accion="leer" data-id="${esc(n.id)}">Marcar leído</button></article>`).join("") || `<p class="vacio">No hay avisos pendientes.</p>`}<p class="nota">Los avisos son internos. Ninguno se envía por WhatsApp.</p>`);
}
async function panelReservas() {
  const items = (await lista("reservas", [["estado", "==", "pendiente_aprobacion"]])).concat(await lista("reservas", [["fecha", "==", hoy()]]));
  const unicos = [...new Map(items.map((r) => [r.id, r])).values()].sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`));
  pintar(`<h1>Reservas</h1><div class="rejilla">${unicos.map((r) => `<article class="tarjeta"><a href="#/panel/reservas/${esc(r.id)}"><strong>${esc(r.fecha)} ${esc(r.hora)}</strong></a><p>${esc(r.clienteNombre)} · ${esc(r.vehiculoResumen)}</p><p class="estado ${esc(r.estado)}">${esc(etiquetaEstado(r.estado))}</p></article>`).join("") || `<p class="vacio">No hay solicitudes pendientes ni reservas de hoy.</p>`}</div>`);
}
async function panelReserva(id) {
  const reserva = await leer(`reservas/${id}`);
  if (!reserva) return pintar(`<p class="vacio">No existe.</p>`);
  const servicios = (reserva.servicios || []).map((s) => `<p>${esc(s.nombre)} ${s.porConfirmar ? `<input data-precio="${esc(s.servicioId)}" type="number" min="0" step="0.01" placeholder="Precio Q">` : dinero(s.precioCentavos)}</p>`).join("");
  pintar(`<article class="tarjeta"><h1>${esc(reserva.clienteNombre)}</h1><p>${esc(reserva.clienteTelefono)} · ${esc(reserva.vehiculoResumen)}</p><p>${esc(reserva.fecha)} ${esc(reserva.hora)} · ${esc(etiquetaEstado(reserva.estado))}</p>${servicios}<p>${esc(reserva.observaciones || "")}</p>${reserva.porConfirmar ? `<button class="btn" data-accion="confirmar-precios" data-id="${esc(id)}">Guardar precios</button>` : ""}${reserva.estado === "pendiente_aprobacion" && !reserva.porConfirmar ? `<button class="btn" data-accion="aprobar" data-id="${esc(id)}">Aprobar</button>` : ""}${reserva.estado === "pendiente_aprobacion" ? `<button class="btn peligro" data-accion="rechazar" data-id="${esc(id)}">Rechazar</button>` : ""}${reserva.estado === "aprobada" ? `<button class="btn" data-accion="recibir" data-id="${esc(id)}">Recibir vehículo</button><button class="btn secundario" data-accion="no-asistio" data-id="${esc(id)}">No se presentó</button><label class="campo"><span>Nueva fecha</span><input id="re-fecha" type="date" value="${esc(reserva.fecha)}"></label><label class="campo"><span>Nueva hora</span><input id="re-hora" value="${esc(reserva.hora)}"></label><button class="btn secundario" data-accion="reprogramar" data-id="${esc(id)}">Reprogramar</button>` : ""}</article>`);
}
async function espacios() {
  if (!location.hash.includes("/panel/espacios")) return;
  const cantidad = estado.config?.capacidadSimultanea || 4;
  const items = [];
  for (let n = 1; n <= cantidad; n += 1) items.push(await leer(`espacios/${n}`));
  pintar(`<h1>Espacios</h1><div class="rejilla espacios">${items.filter(Boolean).map((e) => `<article class="tarjeta espacio"><h2>Espacio ${esc(e.numero)}</h2><p class="estado ${esc(e.estado)}">${esc(etiquetaEstado(e.estado))}</p><p>${esc(e.vehiculoResumen || "Sin vehículo")}</p><p>${esc(e.clienteNombre || "")}</p><p>${esc(e.servicioResumen || "")}</p><p>${e.ingresoEn ? `${minutosTranscurridos(e.ingresoEn)} min en el local` : ""}</p>${e.ordenId ? `<a href="#/panel/ordenes/${esc(e.ordenId)}">Abrir orden</a>` : ""}${e.estado === "pendiente_liberacion" ? `<button class="btn" data-accion="espacio" data-id="${esc(e.numero)}" data-destino="en_limpieza">Pasar a limpieza</button>` : ""}${e.estado === "en_limpieza" ? `<button class="btn" data-accion="espacio" data-id="${esc(e.numero)}" data-destino="disponible">Liberar espacio</button>` : ""}</article>`).join("")}</div>`, () => {
    reloj = setInterval(() => { if (location.hash.includes("/panel/espacios")) espacios(); }, 30000);
  });
}
async function ordenes() {
  const activas = await lista("ordenes", [["estado", "in", ["recibida", "en_inspeccion", "en_proceso", "en_revision_final", "listo_para_entregar"]]]);
  pintar(`<h1>Órdenes abiertas</h1><div class="rejilla">${activas.map((o) => `<article class="tarjeta"><a href="#/panel/ordenes/${esc(o.id)}"><strong>${esc(numeroOrden(o.numero))}</strong></a><p>${esc(o.clienteNombre)} · ${esc(o.vehiculoResumen)}</p><p class="estado ${esc(o.estado)}">${esc(etiquetaEstado(o.estado))}</p></article>`).join("") || `<p class="vacio">No hay vehículos en proceso.</p>`}</div>${puede(rol(), "orden.recibir") ? `<a class="btn separa" href="#/panel/ingreso">Ingreso sin reserva</a>` : ""}`);
}
async function orden(id) {
  const item = await leer(`ordenes/${id}`);
  if (!item) return pintar(`<p class="vacio">No existe la orden.</p>`);
  const fotos = await lista("evidencias", [["ordenId", "==", id]]);
  const destinos = ["en_inspeccion", "en_proceso", "en_revision_final", "listo_para_entregar", "entregado", "cancelada"].filter((destino) => puedeTransicionar(item, destino, rol()) && (destino !== "entregado" || item.estadoPago === "pagado" || item.estadoPago === "sin_cargo" || (rol() === "administrador" && item.entregaSinPagoAutorizada === true)));
  pintar(`<article class="tarjeta"><h1>${esc(numeroOrden(item.numero))}</h1><p>${esc(item.clienteNombre)} · ${esc(item.vehiculoResumen)}</p><p class="estado ${esc(item.estado)}">${esc(etiquetaEstado(item.estado))}</p><p>Total ${dinero(item.totalCentavos)} · Pagado ${dinero(item.totalPagadoCentavos)} · Saldo ${dinero(item.saldoCentavos)} · ${esc(etiquetaEstado(item.estadoPago))}</p><div class="progreso"><i style="width:${progresoOrden(item.estado)}%"></i></div><h2>Servicios contratados</h2><ul>${item.servicios.map((s) => `<li>${esc(s.nombre)} · ${dinero(s.precioCentavos)}</li>`).join("")}</ul><h2>Adicionales</h2><ul>${(item.adicionales || []).map((s) => `<li>${esc(s.nombre)} · ${dinero(s.precioCentavos)}</li>`).join("") || "<li>Ninguno</li>"}</ul>${item.inspeccion ? `<h2>Inspección</h2><p>Rayones: ${esc(item.inspeccion.rayones)} · Golpes: ${esc(item.inspeccion.golpes)} · Objetos: ${esc(item.inspeccion.objetos)}</p>` : ""}${["recibida", "en_inspeccion"].includes(item.estado) && puede(rol(), "orden.inspeccion") ? `<form data-form="inspeccion" data-id="${esc(id)}"><h2>Inspección inicial</h2><label class="campo"><span>Rayones</span><textarea name="rayones"></textarea></label><label class="campo"><span>Golpes</span><textarea name="golpes"></textarea></label><label class="campo"><span>Daños</span><textarea name="danos"></textarea></label><label class="campo"><span>Objetos</span><textarea name="objetos"></textarea></label><label class="campo"><span>Condición</span><select name="condicionGeneral"><option value="buena">Buena</option><option value="regular">Regular</option><option value="deteriorada">Deteriorada</option></select></label><label class="campo"><span>Observación del cliente</span><textarea name="observacionesCliente"></textarea></label><button class="btn">Guardar inspección</button></form>` : ""}<div class="fila">${destinos.map((destino) => `<button class="btn ${destino === "cancelada" ? "peligro" : ""}" data-accion="estado-orden" data-id="${esc(id)}" data-destino="${destino}">${destino === "cancelada" ? "Cancelar orden" : esc(etiquetaEstado(destino))}</button>`).join("")}</div>${puede(rol(), "orden.recibir") && !["entregado", "cancelada"].includes(item.estado) ? `<form data-form="adicional" data-id="${esc(id)}"><h2>Servicio adicional</h2><label class="campo"><span>Nombre</span><input name="nombre" required></label><label class="campo"><span>Precio en quetzales</span><input name="precio" type="number" min="0" step="0.01" required></label><label class="campo"><span>Motivo</span><input name="motivo" required></label><button class="btn secundario">Agregar</button></form>` : ""}${puede(rol(), "descuentos.aplicar") && !["entregado", "cancelada"].includes(item.estado) ? `<form data-form="descuento" data-id="${esc(id)}"><h2>Descuento</h2><label class="campo"><span>Descuento en quetzales</span><input name="descuento" type="number" min="0" step="0.01" required></label><label class="campo"><span>Motivo</span><input name="motivo" required></label><button class="btn secundario">Aplicar descuento</button></form>` : ""}${puede(rol(), "pagos.registrar") && item.saldoCentavos > 0 ? `<form data-form="cobro" data-id="${esc(id)}"><h2>Cobrar saldo ${dinero(item.saldoCentavos)}</h2><label class="campo"><span>Monto</span><input name="monto" type="number" min="0.01" step="0.01" value="${(item.saldoCentavos / 100).toFixed(2)}" required></label><label class="campo"><span>Método</span><select name="metodo">${(estado.config?.metodosPago || []).filter((m) => m.activo).map((m) => `<option value="${esc(m.id)}">${esc(m.nombre)}</option>`).join("")}</select></label><label class="campo"><span>Comprobante</span><input name="comprobante"></label><button class="btn ok">Registrar pago</button></form>` : ""}${puede(rol(), "entrega.sin_pago") && item.saldoCentavos > 0 ? `<button class="btn peligro" data-accion="autorizar-saldo" data-id="${esc(id)}">Autorizar entrega con saldo</button>` : ""}<h2>Fotografías</h2><div class="rejilla rejilla-servicios">${fotos.map((f) => `<figure><img src="${esc(f.url || "")}" alt="${esc(f.tipo)} de la orden ${esc(numeroOrden(item.numero))}"><figcaption>${esc(etiquetaEstado(f.tipo) || f.tipo)}</figcaption></figure>`).join("") || `<p class="vacio">No hay fotografías registradas.</p>`}</div>${puede(rol(), "orden.operar") && !["entregado", "cancelada"].includes(item.estado) ? `<form data-form="foto" data-id="${esc(id)}"><label class="campo"><span>Tipo</span><select name="tipo"><option value="antes">Antes</option><option value="durante">Durante</option><option value="despues">Después</option><option value="inspeccion">Inspección</option></select></label><label class="campo"><span>Imagen</span><input name="archivo" type="file" accept="image/*" required></label><button class="btn">Subir fotografía</button></form>` : ""}</article>`);
}
async function ingresoDirecto() {
  const clientes = (await lista("usuarios")).filter((u) => u.role === "cliente");
  const autos = await lista("vehiculos");
  const servicios = await lista("servicios", [["activo", "==", true]]);
  pintar(`<form class="tarjeta" data-form="ingreso"><h1>Ingreso sin reserva</h1><label class="campo"><span>Cliente</span><select name="clienteUid">${clientes.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join("")}</select></label><label class="campo"><span>Vehículo</span><select name="vehiculoId">${autos.map((v) => `<option value="${esc(v.id)}">${esc(v.marca)} ${esc(v.modelo)} · ${esc(v.ownerUid)}</option>`).join("")}</select></label>${servicios.map((s) => `<label class="check"><input type="checkbox" name="servicio" value="${esc(s.id)}"><span>${esc(s.nombre)}</span></label>`).join("")}<label class="campo"><span>Hora de hoy</span><input name="hora" value="12:00" required></label><button class="btn">Recibir ahora</button></form>`);
}
async function caja() {
  if (!puede(rol(), "caja.gestionar")) return pintar(`<p class="vacio">Su rol no opera la caja.</p>`);
  const actual = await leer("caja/actual");
  const movimientos = actual ? (await lista("caja_movimientos")).filter((m) => m.sesionId === actual.sesionId) : [];
  const historial = await lista("caja_historial");
  const esperado = actual && actual.estado === "abierta" ? (actual.fondoInicialCentavos || 0) + (actual.ingresosEfectivoCentavos || 0) - (actual.egresosCentavos || 0) : null;
  pintar(`<h1>Caja</h1>${actual?.estado === "abierta" ? `<article class="tarjeta"><p>Abierta por ${esc(actual.abiertaNombre)}. Fondo ${dinero(actual.fondoInicialCentavos)}. Efectivo esperado ${dinero(esperado)}.</p><ul>${movimientos.map((m) => `<li>${esc(m.tipo)} ${dinero(m.montoCentavos)} · ${esc(m.motivo || m.referencia)}</li>`).join("") || "<li>Sin movimientos.</li>"}</ul><form data-form="movimiento"><label class="campo"><span>Tipo</span><select name="tipo"><option value="ingreso">Ingreso</option><option value="egreso">Egreso</option></select></label><label class="campo"><span>Monto</span><input name="monto" type="number" min="0.01" step="0.01" required></label><label class="campo"><span>Motivo</span><input name="motivo" required></label><button class="btn">Registrar movimiento</button></form><form data-form="cierre"><label class="campo"><span>Efectivo contado</span><input name="contado" type="number" min="0" step="0.01" required></label><label class="campo"><span>Observación</span><input name="observacion"></label><button class="btn peligro">Cerrar caja</button></form></article>` : `<form class="tarjeta" data-form="apertura"><h2>Abrir caja</h2><label class="campo"><span>Fondo inicial</span><input name="fondo" type="number" min="0" step="0.01" value="0" required></label><button class="btn">Abrir</button></form>`}<h2>Cierres anteriores</h2>${historial.map((h) => `<p>${esc(h.cerradaEn || "")}: esperado ${dinero(h.totalEsperadoCentavos)}, contado ${dinero(h.totalContadoCentavos)}, diferencia ${dinero(h.diferenciaCentavos)}</p>`).join("") || `<p class="vacio">No hay cierres.</p>`}`);
}
async function catalogo() {
  if (!puede(rol(), "servicios.editar")) return pintar(`<p class="vacio">Solo administración edita el catálogo.</p>`);
  const items = await lista("servicios");
  pintar(`<h1>Catálogo</h1>${items.length ? "" : `<button class="btn" data-accion="cargar-catalogo">Cargar catálogo publicado</button>`}<div class="rejilla">${items.sort((a, b) => a.orden - b.orden).map((s) => `<article class="tarjeta"><h2>${esc(s.nombre)}</h2><p>${s.activo ? "Activo" : "Inactivo"} · ${s.precioCentavos == null ? "Sin precio" : dinero(s.precioCentavos)} · ${esc(s.duracionMinutos)} min</p><button data-accion="toggle-servicio" data-id="${esc(s.id)}">${s.activo ? "Desactivar" : "Activar"}</button></article>`).join("")}</div><form class="tarjeta" data-form="servicio"><h2>Nuevo o actualizar por identificador</h2><label class="campo"><span>Identificador</span><input name="id" required placeholder="ejemplo-servicio"></label><label class="campo"><span>Nombre</span><input name="nombre" required></label><label class="campo"><span>Resumen</span><input name="resumen" required></label><label class="campo"><span>Descripción</span><textarea name="descripcion" required></textarea></label><label class="campo"><span>Precio en quetzales, vacío si se cotiza</span><input name="precio" type="number" min="0" step="0.01"></label><label class="campo"><span>Duración estimada en minutos</span><input name="duracion" type="number" min="10" required></label><label class="check"><input type="checkbox" name="activo" checked> Activo</label><button class="btn">Guardar servicio</button></form>`);
}
async function promociones() {
  if (!puede(rol(), "promociones.editar")) return pintar(`<p class="vacio">Solo administración edita promociones.</p>`);
  const items = await lista("promociones");
  pintar(`<h1>Promociones y cupones</h1>${items.map((p) => `<article class="tarjeta"><h2>${esc(p.nombre)}</h2><p>${esc(p.codigo || "Sin código")} · usos ${esc(p.usos || 0)}${p.usosMax ? ` de ${esc(p.usosMax)}` : ""}</p><p>${p.activo ? "Activa" : "Inactiva"}</p></article>`).join("") || `<p class="vacio">No hay promociones.</p>`}<form class="tarjeta" data-form="promo"><h2>Nueva promoción</h2><label class="campo"><span>Nombre</span><input name="nombre" required></label><label class="campo"><span>Descripción</span><textarea name="descripcion"></textarea></label><label class="campo"><span>Tipo</span><select name="tipo"><option value="porcentaje">Porcentaje</option><option value="monto">Monto en quetzales</option></select></label><label class="campo"><span>Valor</span><input name="valor" type="number" min="1" required></label><label class="campo"><span>Código de cupón</span><input name="codigo" required></label><label class="campo"><span>Usos máximos, vacío si no hay límite</span><input name="usosMax" type="number" min="1"></label><label class="campo"><span>Inicio</span><input name="inicio" type="date"></label><label class="campo"><span>Fin</span><input name="fin" type="date"></label><button class="btn">Guardar promoción</button></form>`);
}
async function clientes() {
  if (!puede(rol(), "clientes.ver")) return pintar(`<p class="vacio">Su rol no consulta el listado de clientes.</p>`);
  const personas = (await lista("usuarios")).filter((u) => u.role === "cliente");
  pintar(`<h1>Clientes</h1><div class="rejilla">${personas.map((p) => `<article class="tarjeta"><h2>${esc(p.nombre)}</h2><p>${esc(p.telefono || "")} · ${esc(p.email || "")}</p><p>Entregas: ${esc(p.serviciosEntregados || 0)} ${esClienteFrecuente(p.serviciosEntregados, estado.config || CONFIG_INICIAL) ? "· frecuente" : ""}</p></article>`).join("") || `<p class="vacio">No hay clientes.</p>`}</div>`);
}
async function personal() {
  if (!puede(rol(), "personal.editar")) return pintar(`<p class="vacio">Solo administración asigna roles.</p>`);
  const personas = await lista("usuarios");
  pintar(vistaEmpleados(personas, esc));
}
async function configuracion() {
  if (!puede(rol(), "config.editar")) return pintar(`<p class="vacio">Solo administración cambia la configuración.</p>`);
  const c = estado.config || CONFIG_INICIAL;
  pintar(`<form class="tarjeta" data-form="config"><h1>Configuración</h1><label class="campo"><span>Nombre</span><input name="nombre" value="${esc(c.nombre)}"></label><label class="campo"><span>Dirección</span><input name="direccion" value="${esc(c.direccion)}"></label><label class="campo"><span>Teléfono</span><input name="telefono" value="${esc(c.telefono)}"></label><label class="campo"><span>WhatsApp con código de país</span><input name="whatsapp" value="${esc(c.whatsapp)}"></label><label class="campo"><span>Capacidad simultánea</span><input name="capacidad" type="number" min="1" max="8" value="${esc(c.capacidadSimultanea)}"></label><label class="campo"><span>Apertura</span><input name="apertura" value="${esc(c.horaApertura)}"></label><label class="campo"><span>Cierre</span><input name="cierre" value="${esc(c.horaCierre)}"></label><label class="campo"><span>Visitas para cliente frecuente</span><input name="frecuente" type="number" value="${esc(c.visitasParaFrecuente)}"></label><label class="campo"><span>Días para recordatorio</span><input name="recordatorio" type="number" value="${esc(c.diasRecordatorio)}"></label><label class="campo"><span>Enlace de reseña en Google Maps</span><input name="resena" value="${esc(c.googleMapsResena || "")}" placeholder="https://maps.app.goo.gl/..."></label><p class="nota">El intervalo queda en 30 minutos. La zona horaria es America/Guatemala y la moneda GTQ. Esos valores no se cambian desde aquí. WhatsApp Business API y los pagos en línea no están conectados.</p><button class="btn">Guardar configuración</button></form>`);
}
async function auditoria() {
  if (!puede(rol(), "auditoria.ver")) return pintar(`<p class="vacio">Solo administración consulta la auditoría.</p>`);
  const items = (await lista("auditoria")).sort((a, b) => (b.en || "").localeCompare(a.en || ""));
  pintar(`<h1>Auditoría</h1><table><tr><th>Cuándo</th><th>Acción</th><th>Detalle</th></tr>${items.map((a) => `<tr><td>${esc(a.en)}</td><td>${esc(a.accion)}</td><td>${esc(a.resumen)}</td></tr>`).join("") || `<tr><td colspan="3">Sin registros.</td></tr>`}</table>`);
}
async function cotizaciones() {
  const items = await lista("cotizaciones", [["estado", "==", "pendiente"]]);
  pintar(`<h1>Cotizaciones</h1>${items.map((c) => `<article class="tarjeta"><h2>${esc(c.clienteNombre)}</h2><p>${esc(c.vehiculoResumen)}</p><p>${esc(c.observacion || "")}</p><form data-form="respuesta" data-id="${esc(c.id)}"><label class="campo"><span>Respuesta</span><textarea name="respuesta" required></textarea></label><button class="btn">Responder</button></form></article>`).join("") || `<p class="vacio">No hay cotizaciones pendientes.</p>`}`);
}
async function lobby() {
  pintar(vistaLobby(estado.config || CONFIG_INICIAL, esc));
}
async function gastos() {
  if (!puede(rol(), "gastos.ver")) return pintar(`<p class="vacio">Su rol no consulta los gastos.</p>`);
  let items = [];
  try { items = await lista("gastos"); }
  catch { return pintar(`<p class="error">Los gastos todavía no están autorizados en las reglas publicadas de Firestore. El registro queda listo en la aplicación y no se escribió nada.</p>`); }
  pintar(vistaGastos(items, dinero, esc));
}
async function inventario() {
  if (!puede(rol(), "inventario.editar")) return pintar(`<p class="vacio">Solo administración modifica el inventario.</p>`);
  let items = [];
  try { items = await lista("inventario"); }
  catch { return pintar(`<p class="error">El inventario todavía no está autorizado en las reglas publicadas de Firestore. No se escribió nada.</p>`); }
  pintar(vistaInventario(items, esc));
}
async function fidelizacion() {
  if (!puede(rol(), "fidelizacion.canjear")) return pintar(`<p class="vacio">Su rol no entrega beneficios.</p>`);
  const personas = (await lista("usuarios")).filter((u) => u.role === "cliente");
  pintar(vistaFidelizacion({ clientes: personas, umbral: (estado.config || CONFIG_INICIAL).visitasParaFrecuente || 5, esc }));
}
async function reportes() {
  if (!puede(rol(), "reportes.ver")) return pintar(`<p class="vacio">Su rol no consulta los reportes.</p>`);
  const dia = await leer(`metricas_diarias/${hoy()}`);
  const mes = await leer(`metricas_mensuales/${hoy().slice(0, 7)}`);
  const vendidos = await lista("metricas_servicios");
  let gastosMes = [];
  try { gastosMes = (await lista("gastos")).filter((g) => (g.fecha || "").startsWith(hoy().slice(0, 7))); }
  catch { gastosMes = []; }
  pintar(vistaReportes({ dia, mes, vendidos, gastos: gastosMes, dinero, esc }));
}
async function pagos() {
  if (!puede(rol(), "pagos.registrar")) return pintar(`<p class="vacio">Su rol no consulta los pagos.</p>`);
  const items = await lista("pagos");
  pintar(vistaPagos(items, dinero, esc));
}
async function mas() {
  pintar(`<h1>Más herramientas</h1><div class="rejilla">${ACCESOS.filter(([, , permiso]) => puede(rol(), permiso)).map(([href, texto]) => `<a class="tarjeta" href="#${href}">${texto}</a>`).join("")}<button class="btn peligro" data-accion="salir">Cerrar sesión</button></div>`);
}

const rutas = [
  [/^\/$/, inicio], [/^\/servicios$/, servicios], [/^\/servicios\/([^/]+)$/, servicio], [/^\/entrar$/, entrar], [/^\/registro$/, registro],
  [/^\/vehiculos$/, vehiculos], [/^\/reservar$/, reservar], [/^\/reservas$/, reservasCliente], [/^\/reservas\/([^/]+)$/, seguimiento],
  [/^\/historial$/, historial], [/^\/evaluar\/([^/]+)$/, evaluar], [/^\/cotizar$/, cotizar], [/^\/cuenta$/, cuenta], [/^\/lobby$/, lobby],
  [/^\/panel$/, tablero], [/^\/panel\/reservas$/, panelReservas], [/^\/panel\/reservas\/([^/]+)$/, panelReserva], [/^\/panel\/espacios$/, espacios],
  [/^\/panel\/ordenes$/, ordenes], [/^\/panel\/ordenes\/([^/]+)$/, orden], [/^\/panel\/ingreso$/, ingresoDirecto], [/^\/panel\/caja$/, caja],
  [/^\/panel\/catalogo$/, catalogo], [/^\/panel\/promociones$/, promociones], [/^\/panel\/clientes$/, clientes], [/^\/panel\/personal$/, personal],
  [/^\/panel\/configuracion$/, configuracion], [/^\/panel\/auditoria$/, auditoria], [/^\/panel\/cotizaciones$/, cotizaciones], [/^\/panel\/mas$/, mas],
  [/^\/panel\/gastos$/, gastos], [/^\/panel\/inventario$/, inventario], [/^\/panel\/fidelizacion$/, fidelizacion], [/^\/panel\/reportes$/, reportes], [/^\/panel\/pagos$/, pagos],
];

async function navegar() {
  if (reloj) { clearInterval(reloj); reloj = null; }
  if (!estado.listo) return pintar(`<p>Cargando…</p>`);
  const hash = location.hash.replace("#", "") || "/";
  if (hash.startsWith("/panel") && !esPersonal(rol())) return pintar(`<p class="vacio">Esta área es del personal del local.</p>`);
  const encontrada = coincidir(hash, rutas);
  if (!encontrada) return pintar(`<p class="vacio">Esa pantalla no existe.</p>`);
  try { await encontrada.vista(...encontrada.parametros); }
  catch (error) {
    console.error(error);
    pintar(`<p class="error">No se pudo cargar la pantalla. ${esc(error.message)}</p>`);
  }
}

function centavos(valor) { return Math.round(Number(valor) * 100); }
function datosFormulario(formulario) { return Object.fromEntries(new FormData(formulario).entries()); }

async function alEnviar(evento) {
  const formulario = evento.target.closest("form[data-form]");
  if (!formulario) return;
  evento.preventDefault();
  const boton = formulario.querySelector("button");
  boton?.setAttribute("disabled", "disabled");
  const datos = datosFormulario(formulario);
  const tipo = formulario.dataset.form;
  try {
    let resultado = { ok: true };
    if (tipo === "entrar") {
      const cred = await signInWithEmailAndPassword(auth, datos.email.trim(), datos.password);
      estado.usuario = cred.user;
      estado.perfil = await leer(`usuarios/${cred.user.uid}`);
      location.hash = destinoTrasEntrar();
      toast("Sesión iniciada");
    } else if (tipo === "registro") {
      const cred = await createUserWithEmailAndPassword(auth, datos.email.trim(), datos.password);
      await setDoc(referencia(`usuarios/${cred.user.uid}`), {
        nombre: datos.nombre.trim(), email: cred.user.email, telefono: datos.telefono || "", role: "cliente", activo: true, serviciosEntregados: 0, creadoEn: new Date().toISOString(),
      });
      estado.usuario = cred.user;
      estado.perfil = await leer(`usuarios/${cred.user.uid}`);
      location.hash = "#/";
      toast("Cuenta creada");
    } else if (tipo === "vehiculo") {
      let fotoPath = "";
      if (formulario.foto?.files?.[0]) fotoPath = await subirArchivo(`vehiculos/${estado.usuario.uid}/${crypto.randomUUID()}.jpg`, formulario.foto.files[0]);
      resultado = await ejecutar((tx) => op.guardarVehiculo(tx, { ...ctx(), datos: { ...datos, fotoPath } }));
    } else if (tipo === "reserva") {
      if (!borrador.hora) throw new Error("Seleccione un horario disponible.");
      const serviciosIds = [...formulario.querySelectorAll("input[name=servicio]:checked")].map((n) => n.value);
      if (!serviciosIds.length) throw new Error("Seleccione al menos un servicio.");
      resultado = await ejecutar((tx) => op.crearSolicitudReserva(tx, {
        ...ctx(), id: borrador.reservaId, cliente: { uid: estado.usuario.uid, nombre: estado.perfil.nombre, telefono: estado.perfil.telefono || "" },
        vehiculoId: datos.vehiculoId, servicioIds: serviciosIds, fecha: datos.fecha, hora: borrador.hora, observaciones: datos.observaciones, cuponCodigo: datos.cupon,
      }));
      if (resultado.ok) { borrador.reservaId = crypto.randomUUID(); borrador.servicios = []; location.hash = `#/reservas/${resultado.reserva.id}`; }
    } else if (tipo === "cotizacion") {
      resultado = await ejecutar((tx) => op.crearCotizacion(tx, { ...ctx(), cliente: { uid: estado.usuario.uid, nombre: estado.perfil.nombre }, vehiculoId: datos.vehiculoId, servicioIds: [...formulario.querySelectorAll("input:checked")].map((n) => n.value), observacion: datos.observacion }));
    } else if (tipo === "evaluacion") {
      resultado = await ejecutar((tx) => op.registrarEvaluacion(tx, { ...ctx(), ordenId: formulario.dataset.id, calificacionAtencion: Number(datos.atencion), calificacionServicio: Number(datos.servicio), comentario: datos.comentario, inconveniente: datos.inconveniente }));
    } else if (tipo === "inspeccion") {
      resultado = await ejecutar((tx) => op.guardarInspeccion(tx, { ...ctx(), ordenId: formulario.dataset.id, datos }));
    } else if (tipo === "adicional") {
      resultado = await ejecutar((tx) => op.agregarAdicional(tx, { ...ctx(), ordenId: formulario.dataset.id, nombre: datos.nombre, precioCentavos: centavos(datos.precio), motivo: datos.motivo }));
    } else if (tipo === "descuento") {
      resultado = await ejecutar((tx) => op.aplicarDescuento(tx, { ...ctx(), ordenId: formulario.dataset.id, descuentoCentavos: centavos(datos.descuento), motivo: datos.motivo }));
    } else if (tipo === "cobro") {
      resultado = await ejecutar((tx) => op.registrarPago(tx, { ...ctx(), ordenId: formulario.dataset.id, idempotencyKey: borrador.clavePago, montoCentavos: centavos(datos.monto), metodo: datos.metodo, comprobante: datos.comprobante }));
      if (resultado.ok && !resultado.idempotente) borrador.clavePago = crypto.randomUUID();
    } else if (tipo === "apertura") {
      resultado = await ejecutar((tx) => op.abrirCaja(tx, { ...ctx(), fondoInicialCentavos: centavos(datos.fondo) }));
    } else if (tipo === "movimiento") {
      resultado = await ejecutar((tx) => op.movimientoCaja(tx, { ...ctx(), tipo: datos.tipo, montoCentavos: centavos(datos.monto), motivo: datos.motivo }));
    } else if (tipo === "cierre") {
      resultado = await ejecutar((tx) => op.cerrarCaja(tx, { ...ctx(), totalContadoCentavos: centavos(datos.contado), observacion: datos.observacion }));
    } else if (tipo === "servicio") {
      const precio = datos.precio === "" ? null : centavos(datos.precio);
      resultado = await ejecutar((tx) => op.guardarServicio(tx, { ...ctx(), servicio: { id: datos.id.trim(), nombre: datos.nombre, resumen: datos.resumen, descripcion: datos.descripcion, precioCentavos: precio, duracionMinutos: Number(datos.duracion), activo: formulario.activo.checked, categoria: "servicio", orden: 500, imagen: "assets/logos/logo.jpg", imagenAlt: datos.nombre, incluye: [], preciosPorTipo: {}, precioDesde: false, tiposVehiculo: [] } }));
    } else if (tipo === "promo") {
      const id = crypto.randomUUID();
      const codigo = datos.codigo.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (!codigo) throw new Error("El código del cupón solo puede usar letras y números.");
      const promocion = { id, nombre: datos.nombre, descripcion: datos.descripcion, tipo: datos.tipo, valor: datos.tipo === "monto" ? centavos(datos.valor) : Number(datos.valor), codigo, usosMax: datos.usosMax ? Number(datos.usosMax) : null, usos: 0, inicio: datos.inicio || null, fin: datos.fin || null, activo: true };
      await setDoc(referencia(`promociones/${id}`), promocion);
      await setDoc(referencia(`cupones/${promocion.codigo}`), { promocionId: id });
      toast("Promoción guardada");
    } else if (tipo === "config") {
      resultado = await ejecutar((tx) => op.guardarConfiguracion(tx, { ...ctx(), config: { ...(estado.config || CONFIG_INICIAL), nombre: datos.nombre, direccion: datos.direccion, telefono: datos.telefono, whatsapp: datos.whatsapp, capacidadSimultanea: Number(datos.capacidad), horaApertura: datos.apertura, horaCierre: datos.cierre, visitasParaFrecuente: Number(datos.frecuente), diasRecordatorio: Number(datos.recordatorio), googleMapsResena: datos.resena } }));
      if (resultado.ok) estado.config = resultado.config;
    } else if (tipo === "personal") {
      const secundaria = initializeApp(firebaseConfig, `alta-${Date.now()}`);
      const auth2 = getAuth(secundaria);
      if (usarEmulador) connectAuthEmulator(auth2, "http://127.0.0.1:9099", { disableWarnings: true });
      const cred = await createUserWithEmailAndPassword(auth2, datos.email.trim(), datos.password);
      await setDoc(referencia(`usuarios/${cred.user.uid}`), { nombre: datos.nombre.trim(), email: cred.user.email, role: datos.role, activo: true, serviciosEntregados: 0, creadoEn: new Date().toISOString() });
      await signOut(auth2);
      toast("Usuario de personal creado");
    } else if (tipo === "respuesta") {
      resultado = await ejecutar((tx) => op.responderCotizacion(tx, { ...ctx(), cotizacionId: formulario.dataset.id, respuesta: datos.respuesta }));
    } else if (tipo === "gasto") {
      resultado = await ejecutar((tx) => op.registrarGasto(tx, { ...ctx(), categoria: datos.categoria, descripcion: datos.descripcion, montoCentavos: centavos(datos.monto), responsable: datos.responsable, comprobante: datos.comprobante }));
    } else if (tipo === "inventario") {
      resultado = await ejecutar((tx) => op.guardarProducto(tx, { ...ctx(), id: datos.id.trim(), nombre: datos.nombre, tipo: datos.tipo, cantidad: Number(datos.cantidad), minimo: Number(datos.minimo || 0) }));
    } else if (tipo === "ingreso") {
      resultado = await ejecutar((tx) => op.ingresarSinReserva(tx, { ...ctx(), clienteUid: datos.clienteUid, vehiculoId: datos.vehiculoId, servicioIds: [...formulario.querySelectorAll("input:checked")].map((n) => n.value), fecha: hoy(), hora: datos.hora }));
      if (resultado.ok) location.hash = `#/panel/ordenes/${resultado.orden.id}`;
    } else if (tipo === "foto") {
      const archivo = formulario.archivo.files[0];
      const blob = await comprimir(archivo);
      const idFoto = crypto.randomUUID();
      const ruta = `ordenes/${formulario.dataset.id}/${idFoto}.jpg`;
      await uploadBytes(ref(almacenamiento, ruta), blob, { contentType: "image/jpeg" });
      const url = await getDownloadURL(ref(almacenamiento, ruta));
      resultado = await ejecutar((tx) => op.registrarEvidencia(tx, { ...ctx(), ordenId: formulario.dataset.id, tipo: datos.tipo, ruta, url, evidenciaId: idFoto }));
    }
    if (resultado && resultado.ok === false) toast(resultado.mensaje, "error");
    else if (!["entrar", "registro", "promo", "personal"].includes(tipo) && resultado?.ok) toast(resultado.idempotente ? "Esa operación ya estaba registrada" : "Listo");
    if (resultado?.ok !== false && !["entrar", "registro"].includes(tipo)) navegar();
  } catch (error) {
    console.error(error);
    toast(mensajeAuth(error), "error");
  } finally { boton?.removeAttribute("disabled"); }
}

async function alClic(evento) {
  const boton = evento.target.closest("[data-accion]");
  if (!boton || boton.dataset.ocupado) return;
  const nombre = boton.dataset.accion;
  if (nombre === "hora") {
    borrador.hora = boton.dataset.hora;
    document.querySelectorAll(".horario button").forEach((n) => n.classList.remove("elegida"));
    boton.classList.add("elegida");
    return;
  }
  boton.dataset.ocupado = "1";
  try {
    let resultado = { ok: true };
    const id = boton.dataset.id;
    if (nombre === "salir") { await signOut(auth); location.hash = "#/"; }
    else if (nombre === "practica") {
      document.querySelector("[name=email]").value = boton.dataset.correo;
      document.querySelector("[name=password]").value = "Practica2026!";
    } else if (nombre === "aprobar") resultado = await ejecutar((tx) => op.aprobarReserva(tx, { ...ctx(), reservaId: id }));
    else if (nombre === "rechazar") {
      const motivo = prompt("Motivo del rechazo");
      if (!motivo) return;
      resultado = await ejecutar((tx) => op.rechazarReserva(tx, { ...ctx(), reservaId: id, motivo }));
    } else if (nombre === "confirmar-precios") {
      const precios = {};
      document.querySelectorAll("[data-precio]").forEach((n) => { precios[n.dataset.precio] = centavos(n.value); });
      resultado = await ejecutar((tx) => op.confirmarPrecios(tx, { ...ctx(), reservaId: id, precios }));
    } else if (nombre === "recibir") resultado = await ejecutar((tx) => op.recibirVehiculo(tx, { ...ctx(), reservaId: id }));
    else if (nombre === "no-asistio") resultado = await ejecutar((tx) => op.marcarNoAsistio(tx, { ...ctx(), reservaId: id, motivo: "No se presentó" }));
    else if (nombre === "reprogramar") resultado = await ejecutar((tx) => op.reprogramarReserva(tx, { ...ctx(), reservaId: id, fecha: document.querySelector("#re-fecha").value, hora: document.querySelector("#re-hora").value }));
    else if (nombre === "cancelar-reserva") {
      const motivo = prompt("Motivo de la cancelación");
      if (!motivo) return;
      resultado = await ejecutar((tx) => op.cancelarReserva(tx, { ...ctx(), reservaId: id, motivo }));
    } else if (nombre === "estado-orden") {
      let motivo = "";
      if (boton.dataset.destino === "cancelada") {
        motivo = prompt("Motivo de la cancelación") || "";
        if (!motivo) return;
      }
      if (boton.dataset.destino === "entregado" && !confirm("¿Confirma la entrega del vehículo?")) return;
      resultado = await ejecutar((tx) => op.cambiarEstadoOrden(tx, { ...ctx(), ordenId: id, destino: boton.dataset.destino, motivo }));
    } else if (nombre === "autorizar-saldo") {
      const motivo = prompt("Motivo de la autorización");
      if (!motivo) return;
      resultado = await ejecutar((tx) => op.autorizarEntregaSinPago(tx, { ...ctx(), ordenId: id, motivo }));
    } else if (nombre === "espacio") resultado = await ejecutar((tx) => op.cambiarEspacio(tx, { ...ctx(), espacioId: id, destino: boton.dataset.destino }));
    else if (nombre === "canje") resultado = await ejecutar((tx) => op.registrarCanje(tx, { ...ctx(), clienteUid: id }));
    else if (nombre === "leer") await updateDoc(referencia(`notificaciones/${id}`), { leida: true });
    else if (nombre === "cargar-catalogo") {
      for (const servicio of SERVICIOS_INICIALES) {
        resultado = await ejecutar((tx) => op.guardarServicio(tx, { ...ctx(), servicio }));
        if (!resultado.ok) break;
      }
    } else if (nombre === "toggle-servicio") {
      const actual = await leer(`servicios/${id}`);
      resultado = await ejecutar((tx) => op.guardarServicio(tx, { ...ctx(), servicio: { ...actual, activo: !actual.activo } }));
    }
    if (resultado && resultado.ok === false) toast(resultado.mensaje, "error");
    else if (nombre !== "practica" && nombre !== "hora") toast(resultado?.idempotente ? "Ya estaba registrado" : "Listo");
    if (resultado?.ok && resultado.orden?.id && nombre === "recibir") location.hash = `#/panel/ordenes/${resultado.orden.id}`;
    else if (nombre !== "practica") navegar();
  } catch (error) {
    console.error(error);
    toast(mensajeAuth(error), "error");
  } finally { delete boton.dataset.ocupado; }
}

function mensajeAuth(error) {
  const mapa = { "auth/invalid-credential": "Correo o contraseña incorrectos.", "auth/email-already-in-use": "Ese correo ya tiene cuenta.", "auth/weak-password": "La contraseña debe tener al menos 8 caracteres.", "auth/invalid-email": "El correo no es válido." };
  return mapa[error.code] || error.message || "No se pudo completar.";
}
async function comprimir(archivo) {
  if (!archivo.type.startsWith("image/")) throw new Error("Solo se aceptan imágenes");
  const imagen = await createImageBitmap(archivo);
  const escala = Math.min(1, 1600 / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext("2d").drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  const blob = await new Promise((resolver) => lienzo.toBlob(resolver, "image/jpeg", 0.82));
  if (!blob || blob.size > 4.5 * 1024 * 1024) throw new Error("La fotografía no pudo quedar dentro del tamaño permitido");
  return blob;
}
async function subirArchivo(ruta, archivo) {
  const blob = await comprimir(archivo);
  await uploadBytes(ref(almacenamiento, ruta), blob, { contentType: "image/jpeg" });
  return ruta;
}

document.querySelector("#app").addEventListener("click", alClic);
document.querySelector("#app").addEventListener("submit", alEnviar);
document.querySelector("#app").addEventListener("change", (evento) => {
  if (evento.target.name === "servicio") {
    borrador.servicios = [...document.querySelectorAll("input[name=servicio]:checked")].map((n) => n.value);
    if (location.hash === "#/reservar") reservar();
  }
});
window.addEventListener("hashchange", navegar);

onAuthStateChanged(auth, async (usuario) => {
  estado.usuario = usuario;
  try {
    estado.config = await leer("config/negocio");
    estado.perfil = usuario ? await leer(`usuarios/${usuario.uid}`) : null;
  } catch (error) {
    console.error(error);
    estado.config = null;
  }
  estado.listo = true;
  navegar();
});

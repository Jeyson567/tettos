import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { CONFIG_INICIAL } from "../public/js/domain.js";
import { SERVICIOS_INICIALES, tarifaDesdeServicios } from "../public/js/catalogo.js";

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";

const aplicacion = initializeApp({ projectId: "tettos-carwash" });
const auth = getAuth(aplicacion);
const db = getFirestore(aplicacion);
const clave = "Practica2026!";
const cuentas = [
  ["admin@tettos.test", "Administrador de práctica", "administrador"],
  ["recepcion@tettos.test", "Recepción de práctica", "recepcion"],
  ["operador@tettos.test", "Operador de práctica", "operador"],
  ["caja@tettos.test", "Caja de práctica", "caja"],
  ["cliente@tettos.test", "Cliente de práctica", "cliente"],
];

for (const [email, nombre, role] of cuentas) {
  let usuario;
  try {
    usuario = await auth.getUserByEmail(email);
  } catch {
    usuario = await auth.createUser({ email, password: clave, displayName: nombre, emailVerified: true });
  }
  const perfil = db.doc(`usuarios/${usuario.uid}`);
  if (!(await perfil.get()).exists) {
    await perfil.set({
      nombre, email, role, activo: true, serviciosEntregados: 0, telefono: "", creadoEn: new Date().toISOString(),
    });
  }
  if (role === "cliente") {
    const vehiculo = db.doc("vehiculos/practica-cliente");
    if (!(await vehiculo.get()).exists) {
      const ahora = new Date().toISOString();
      await vehiculo.set({
        id: "practica-cliente", establecimientoId: "tettos-poptun", ownerUid: usuario.uid,
        marca: "Toyota", modelo: "Corolla", anio: 2020, tipo: "sedan", color: "Blanco",
        placa: "", placaNorm: "", fotoPath: "", activo: true, creadoEn: ahora, actualizadoEn: ahora,
      });
    }
  }
}

if (!(await db.doc("config/negocio").get()).exists) await db.doc("config/negocio").set({ ...CONFIG_INICIAL });
if (!(await db.doc("contadores/ordenes").get()).exists) await db.doc("contadores/ordenes").set({ ultimo: 0 });
if (!(await db.doc("sistema/arranque").get()).exists) {
  await db.doc("sistema/arranque").set({ email: "admin@tettos.test", consumido: true });
}
for (const servicio of SERVICIOS_INICIALES) {
  const ref = db.doc(`servicios/${servicio.id}`);
  if (!(await ref.get()).exists) await ref.set(servicio);
}
const servicios = [];
for (const servicio of SERVICIOS_INICIALES) {
  const snap = await db.doc(`servicios/${servicio.id}`).get();
  if (snap.exists) servicios.push({ id: snap.id, ...snap.data() });
}
if (!(await db.doc("tarifas/vigentes").get()).exists) {
  await db.doc("tarifas/vigentes").set(tarifaDesdeServicios(servicios, new Date().toISOString()));
}
for (let n = 1; n <= 4; n += 1) {
  const ref = db.doc(`espacios/${n}`);
  if (!(await ref.get()).exists) {
    await ref.set({
      numero: n, estado: "disponible", establecimientoId: "tettos-poptun", reservaId: null, ordenId: null,
      clienteNombre: "", vehiculoResumen: "", servicioResumen: "", ingresoEn: null, responsableUid: null, responsableNombre: "",
    });
  }
}

console.log("Emulador local sembrado. Cuentas de práctica @tettos.test, contraseña Practica2026!");
process.exit(0);

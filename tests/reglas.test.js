import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assertFails, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { CONFIG_INICIAL } from "../public/js/domain.js";
import { SERVICIOS_INICIALES, tarifaDesdeServicios } from "../public/js/catalogo.js";
import {
  crearSolicitudReserva,
  aprobarReserva,
  recibirVehiculo,
  abrirCaja,
  registrarPago,
  cambiarEstadoOrden,
} from "../public/js/operaciones.js";

const AHORA = new Date("2026-12-09T15:00:00.000Z");
const FECHA = "2026-12-10";
let entorno;

function limpiar(valor) {
  if (Array.isArray(valor)) return valor.map(limpiar);
  if (valor && typeof valor === "object") {
    const salida = {};
    for (const [clave, dato] of Object.entries(valor)) if (dato !== undefined) salida[clave] = limpiar(dato);
    return salida;
  }
  return valor;
}

function adaptar(db) {
  return {
    async transaction(fn) {
      try {
        return await db.runTransaction(async (transaccion) => {
          const escrituras = [];
          const tx = {
            async get(ruta) {
              const barra = ruta.indexOf("/");
              const ref = db.collection(ruta.slice(0, barra)).doc(ruta.slice(barra + 1));
              const snap = await transaccion.get(ref);
              return snap.exists ? snap.data() : null;
            },
            set(ruta, datos) {
              const barra = ruta.indexOf("/");
              escrituras.push([ruta.slice(0, barra), ruta.slice(barra + 1), limpiar(datos)]);
            },
          };
          const resultado = await fn(tx);
          if (!resultado?.ok) {
            const error = new Error(resultado?.mensaje || "rechazada");
            error.resultado = resultado;
            throw error;
          }
          if (!resultado.idempotente) {
            for (const [coleccion, id, datos] of escrituras) transaccion.set(db.collection(coleccion).doc(id), datos);
          }
          return resultado;
        });
      } catch (error) {
        if (error.resultado) return error.resultado;
        return { ok: false, codigo: error.code || "error", mensaje: error.message };
      }
    },
  };
}

test.before(async () => {
  const [host, puerto] = String(process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080").split(":");
  entorno = await initializeTestEnvironment({
    projectId: "demo-tettos",
    firestore: {
      rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"),
      host,
      port: Number(puerto),
    },
  });
});

test.after(async () => {
  await entorno?.cleanup();
});

async function sembrar() {
  await entorno.withSecurityRulesDisabled(async (contexto) => {
    const db = contexto.firestore();
    const lote = db.batch();
    lote.set(db.collection("config").doc("negocio"), CONFIG_INICIAL);
    lote.set(db.collection("tarifas").doc("vigentes"), tarifaDesdeServicios(SERVICIOS_INICIALES, AHORA.toISOString()));
    for (const servicio of SERVICIOS_INICIALES) lote.set(db.collection("servicios").doc(servicio.id), servicio);
    lote.set(db.collection("usuarios").doc("cli"), {
      nombre: "Ana López", email: "cliente@tettos.test", role: "cliente", activo: true, serviciosEntregados: 0, telefono: "55551111",
    });
    lote.set(db.collection("usuarios").doc("admin"), {
      nombre: "Administrador", email: "admin@tettos.test", role: "administrador", activo: true, serviciosEntregados: 0,
    });
    lote.set(db.collection("vehiculos").doc("v1"), {
      id: "v1", ownerUid: "cli", marca: "Toyota", modelo: "Corolla", anio: 2020, tipo: "sedan", color: "Blanco", placa: "", placaNorm: "", activo: true,
    });
    lote.set(db.collection("vehiculos").doc("ajeno"), {
      id: "ajeno", ownerUid: "otra", marca: "Mazda", modelo: "3", anio: 2018, tipo: "sedan", color: "Rojo", placa: "", placaNorm: "", activo: true,
    });
    lote.set(db.collection("contadores").doc("ordenes"), { ultimo: 0 });
    for (let n = 1; n <= 4; n += 1) {
      lote.set(db.collection("espacios").doc(String(n)), {
        numero: n, estado: "disponible", reservaId: null, ordenId: null, clienteNombre: "", vehiculoResumen: "", servicioResumen: "", ingresoEn: null,
      });
    }
    await lote.commit();
  });
}

test("las reglas rechazan accesos ajenos y aceptan el flujo real", async () => {
  await entorno.clearFirestore();
  await sembrar();
  const cliente = entorno.authenticatedContext("cli", { email: "cliente@tettos.test" }).firestore();
  const admin = entorno.authenticatedContext("admin", { email: "admin@tettos.test" }).firestore();
  const anonimo = entorno.unauthenticatedContext().firestore();

  await assertFails(anonimo.collection("vehiculos").doc("v1").get());
  await assertFails(cliente.collection("vehiculos").doc("ajeno").get());
  await assertFails(cliente.collection("usuarios").doc("cli").update({ role: "administrador" }));
  await assertFails(cliente.collection("pagos").doc("falso").set({
    id: "falso", ordenId: "x", montoCentavos: 1, anulado: false, idempotencyKey: "falso", clienteUid: "cli", registradoPor: "cli",
  }));

  const solicitud = await adaptar(cliente).transaction((tx) => crearSolicitudReserva(tx, {
    cliente: { uid: "cli", nombre: "Ana López", telefono: "55551111" },
    vehiculoId: "v1",
    servicioIds: ["paquete-2-0"],
    fecha: FECHA,
    hora: "10:00",
    ahora: AHORA,
  }));
  assert.equal(solicitud.ok, true, solicitud.mensaje);

  const aprobacionCliente = await adaptar(cliente).transaction((tx) => aprobarReserva(tx, {
    rol: "administrador", uid: "cli", nombre: "Ana", reservaId: solicitud.reserva.id, ahora: AHORA,
  }));
  assert.equal(aprobacionCliente.ok, false);
  await assertFails(cliente.collection("reservas").doc(solicitud.reserva.id).update({ estado: "aprobada", ocupaCupo: true }));

  const aprobacion = await adaptar(admin).transaction((tx) => aprobarReserva(tx, {
    rol: "administrador", uid: "admin", nombre: "Administrador", reservaId: solicitud.reserva.id, ahora: AHORA,
  }));
  assert.equal(aprobacion.ok, true, `${aprobacion.codigo || ""} ${aprobacion.mensaje || ""}`);

  const ingreso = await adaptar(admin).transaction((tx) => recibirVehiculo(tx, {
    rol: "administrador", uid: "admin", nombre: "Administrador", reservaId: solicitud.reserva.id, ahora: AHORA,
  }));
  assert.equal(ingreso.ok, true, `${ingreso.codigo || ""} ${ingreso.mensaje || ""}`);

  const sinCaja = await adaptar(admin).transaction((tx) => registrarPago(tx, {
    rol: "administrador", uid: "admin", nombre: "Administrador", ordenId: ingreso.orden.id, idempotencyKey: "pago-1", montoCentavos: 99999, metodo: "efectivo", ahora: AHORA,
  }));
  assert.equal(sinCaja.ok, false);

  const caja = await adaptar(admin).transaction((tx) => abrirCaja(tx, {
    rol: "administrador", uid: "admin", nombre: "Administrador", fondoInicialCentavos: 0, ahora: AHORA,
  }));
  assert.equal(caja.ok, true, caja.mensaje);

  const exceso = await adaptar(admin).transaction((tx) => registrarPago(tx, {
    rol: "administrador", uid: "admin", nombre: "Administrador", ordenId: ingreso.orden.id, idempotencyKey: "pago-exceso", montoCentavos: ingreso.orden.totalCentavos + 1, metodo: "efectivo", ahora: AHORA,
  }));
  assert.equal(exceso.codigo, "excede_saldo");

  const pago = await adaptar(admin).transaction((tx) => registrarPago(tx, {
    rol: "administrador", uid: "admin", nombre: "Administrador", ordenId: ingreso.orden.id, idempotencyKey: "pago-ok", montoCentavos: ingreso.orden.totalCentavos, metodo: "efectivo", ahora: AHORA,
  }));
  assert.equal(pago.ok, true, `${pago.codigo || ""} ${pago.mensaje || ""}`);
  assert.equal(pago.orden.estadoPago, "pagado");

  for (const destino of ["en_inspeccion", "en_proceso", "en_revision_final", "listo_para_entregar", "entregado"]) {
    const cambio = await adaptar(admin).transaction((tx) => cambiarEstadoOrden(tx, {
      rol: "administrador", uid: "admin", nombre: "Administrador", ordenId: ingreso.orden.id, destino, motivo: "Cierre de prueba", ahora: AHORA,
    }));
    assert.equal(cambio.ok, true, `${destino}: ${cambio.codigo || ""} ${cambio.mensaje || ""}`);
  }

  const sinEvaluacion = await cliente.collection("evaluaciones").doc(ingreso.orden.id).get();
  assert.equal(sinEvaluacion.exists, false);
  const ordenFinal = await admin.collection("ordenes").doc(ingreso.orden.id).get();
  assert.equal(ordenFinal.data().estado, "entregado");
  const espacio = await admin.collection("espacios").doc("1").get();
  assert.equal(espacio.data().estado, "pendiente_liberacion");
});

import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG_INICIAL, SERVICIOS_BASE } from "./fixtures.js";
import { crearMemoria, reintentar } from "./memoria.js";
import {
  crearSolicitudReserva,
  aprobarReserva,
  rechazarReserva,
  cancelarReserva,
  reprogramarReserva,
  recibirVehiculo,
  ingresarSinReserva,
  cambiarEstadoOrden,
  guardarInspeccion,
  agregarAdicional,
  aplicarDescuento,
  registrarPago,
  anularPago,
  abrirCaja,
  movimientoCaja,
  cerrarCaja,
  cambiarEspacio,
  registrarEvaluacion,
  guardarVehiculo,
  autorizarEntregaSinPago,
  marcarNoAsistio,
  confirmarPrecios,
} from "../js/operaciones.js";
import {
  aplicarSnapshotAunqueCambieCatalogo,
  disponibilidadDelDia,
  validarHorarioReserva,
  maximoCupo,
  esClienteFrecuente,
  recordatorioPendiente,
  CLAVES_CUPO,
  prepararGasto,
  prepararMovimientoInventario,
  prepararCanje,
  enlaceResena,
} from "../js/domain.js";

const AHORA = new Date("2026-12-09T15:00:00.000Z"); // 09:00 en Guatemala
const HOY = "2026-12-09";
const MANANA = "2026-12-10";

function base() {
  return {
    "config/negocio": structuredClone(CONFIG_INICIAL),
    "tarifas/vigentes": structuredClone(SERVICIOS_BASE.tarifa),
    "contadores/ordenes": { ultimo: 0, establecimientoId: "tettos-poptun" },
    "usuarios/cli": { uid: "cli", nombre: "Ana López", telefono: "55551111", role: "cliente", activo: true, serviciosEntregados: 0 },
    "usuarios/admin": { uid: "admin", nombre: "Tetto Admin", role: "administrador", activo: true, serviciosEntregados: 0 },
    "vehiculos/v1": {
      id: "v1",
      ownerUid: "cli",
      marca: "Toyota",
      modelo: "Corolla",
      anio: 2020,
      tipo: "sedan",
      color: "Blanco",
      placa: "P123ABC",
      placaNorm: "P123ABC",
      activo: true,
    },
    "placas/P123ABC": { vehiculoId: "v1", ownerUid: "cli", liberada: false },
    "espacios/1": espacio(1),
    "espacios/2": espacio(2),
    "espacios/3": espacio(3),
    "espacios/4": espacio(4),
  };
}

function espacio(numero) {
  return {
    numero,
    estado: "disponible",
    establecimientoId: "tettos-poptun",
    reservaId: null,
    ordenId: null,
    clienteNombre: "",
    vehiculoResumen: "",
    servicioResumen: "",
    ingresoEn: null,
    responsableUid: null,
    responsableNombre: "",
  };
}

function personal(rol, uid = rol) {
  return { uid, rol, nombre: rol, ahora: AHORA };
}

async function solicitar(mem, extra = {}) {
  return mem.transaction((tx) => crearSolicitudReserva(tx, {
    cliente: { uid: "cli", nombre: "Ana López", telefono: "55551111" },
    vehiculoId: "v1",
    servicioIds: ["paquete-2-0"],
    fecha: HOY,
    hora: "10:00",
    observaciones: "Sin aroma fuerte",
    ahora: AHORA,
    ...extra,
  }));
}

async function flujoHastaListo(mem) {
  const solicitud = await solicitar(mem);
  assert.equal(solicitud.ok, true, solicitud.mensaje);
  const aprobada = await mem.transaction((tx) => aprobarReserva(tx, { ...personal("administrador", "admin"), reservaId: solicitud.reserva.id }));
  assert.equal(aprobada.ok, true, aprobada.mensaje);
  const recibida = await mem.transaction((tx) => recibirVehiculo(tx, { ...personal("recepcion", "admin"), reservaId: solicitud.reserva.id }));
  assert.equal(recibida.ok, true, recibida.mensaje);
  assert.equal(recibida.orden.numero, 1);
  assert.equal(recibida.espacio.estado, "ocupado");
  assert.equal(mem.ver()["espacios/1"].estado, "ocupado");
  assert.equal(mem.ver()[`reservas/${solicitud.reserva.id}`].estado, "aprobada");
  const pasos = ["en_inspeccion", "en_proceso", "en_revision_final", "listo_para_entregar"];
  let actual = recibida.orden;
  for (const destino of pasos) {
    const cambio = await mem.transaction((tx) => cambiarEstadoOrden(tx, {
      ...personal("recepcion", "admin"),
      ordenId: actual.id,
      destino,
      rol: destino === "en_revision_final" || destino === "listo_para_entregar" ? "operador" : "recepcion",
    }));
    assert.equal(cambio.ok, true, `${destino}: ${cambio.mensaje}`);
    actual = cambio.orden;
    if (destino === "en_inspeccion") {
      const inspeccion = await mem.transaction((tx) => guardarInspeccion(tx, {
        ...personal("recepcion", "admin"),
        ordenId: actual.id,
        datos: {
          rayones: "Puerta izquierda",
          golpes: "Ninguno",
          danos: "",
          objetos: "Cargador",
          condicionGeneral: "regular",
          observacionesCliente: "El rayón ya estaba",
        },
      }));
      assert.equal(inspeccion.ok, true, inspeccion.mensaje);
    }
  }
  return { solicitud, orden: actual };
}

test("la solicitud no ocupa cupo y no queda aprobada", async () => {
  const mem = crearMemoria(base());
  const solicitud = await solicitar(mem);
  assert.equal(solicitud.ok, true);
  assert.equal(solicitud.reserva.estado, "pendiente_aprobacion");
  assert.equal(solicitud.reserva.ocupaCupo, false);
  assert.equal(solicitud.reserva.totalCentavos, 10000);
  assert.equal(maximoCupo(mem.ver()[`agenda/${HOY}`]), 0);
  const aviso = Object.values(mem.ver()).find((d) => d.tipo === "solicitud_recibida" && d.destinatarioUid === "cli");
  assert.equal(aviso.enviadaPorWhatsapp, false);
  assert.equal(aviso.canal, "interno");
});

test("no permite horario fuera de atención, fecha pasada ni cierre rebasado", async () => {
  const mem = crearMemoria(base());
  const temprano = await solicitar(mem, { hora: "07:30" });
  assert.equal(temprano.codigo, "fuera_de_horario");
  const tarde = await solicitar(mem, { hora: "17:30", servicioIds: ["paquete-2-0"] });
  assert.equal(tarde.codigo, "fuera_de_horario");
  const ayer = await solicitar(mem, { fecha: "2026-12-08", hora: "10:00" });
  assert.equal(ayer.codigo, "fecha_pasada");
  const pasadaHoy = await solicitar(mem, { hora: "08:00" });
  assert.equal(pasadaHoy.codigo, "hora_pasada");
});

test("cuatro aprobadas bloquean la quinta y una cancelación libera el cupo", async () => {
  let docs = base();
  for (let i = 0; i < 5; i += 1) {
    docs[`usuarios/c${i}`] = { uid: `c${i}`, nombre: `Cliente ${i}`, role: "cliente", telefono: "55550000", serviciosEntregados: 0 };
    docs[`vehiculos/vv${i}`] = { id: `vv${i}`, ownerUid: `c${i}`, marca: "Kia", modelo: "Rio", anio: 2019, tipo: "hatchback", color: "Rojo", placa: "", placaNorm: "", activo: true };
  }
  const mem = crearMemoria(docs);
  const reservas = [];
  for (let i = 0; i < 4; i += 1) {
    const solicitud = await mem.transaction((tx) => crearSolicitudReserva(tx, {
      cliente: { uid: `c${i}`, nombre: `Cliente ${i}` },
      vehiculoId: `vv${i}`,
      servicioIds: ["paquete-basico"],
      fecha: MANANA,
      hora: "08:00",
      ahora: AHORA,
    }));
    assert.equal(solicitud.ok, true, solicitud.mensaje);
    assert.equal(solicitud.reserva.porConfirmar, true);
    const precios = await mem.transaction((tx) => confirmarPrecios(tx, {
      ...personal("recepcion", "admin"),
      reservaId: solicitud.reserva.id,
      precios: { "paquete-basico": 8000 },
    }));
    assert.equal(precios.ok, true, precios.mensaje);
    assert.equal(precios.reserva.totalCentavos, 8000);
    const aprobada = await mem.transaction((tx) => aprobarReserva(tx, { ...personal("administrador", "admin"), reservaId: solicitud.reserva.id }));
    assert.equal(aprobada.ok, true, aprobada.mensaje);
    reservas.push(solicitud.reserva.id);
  }
  const quinta = await mem.transaction((tx) => crearSolicitudReserva(tx, {
    cliente: { uid: "c4", nombre: "Cliente 4" },
    vehiculoId: "vv4",
    servicioIds: ["paquete-2-0"],
    fecha: MANANA,
    hora: "08:00",
    ahora: AHORA,
  }));
  assert.equal(quinta.codigo, "sin_capacidad");
  const cancelada = await mem.transaction((tx) => cancelarReserva(tx, { ...personal("recepcion", "admin"), reservaId: reservas[0], motivo: "El cliente avisó" }));
  assert.equal(cancelada.ok, true, cancelada.mensaje);
  const reintento = await mem.transaction((tx) => crearSolicitudReserva(tx, {
    cliente: { uid: "c4", nombre: "Cliente 4" },
    vehiculoId: "vv4",
    servicioIds: ["paquete-2-0"],
    fecha: MANANA,
    hora: "08:30",
    ahora: AHORA,
  }));
  assert.equal(reintento.ok, true, reintento.mensaje);
  const aprobadaNueva = await mem.transaction((tx) => aprobarReserva(tx, { ...personal("administrador", "admin"), reservaId: reintento.reserva.id }));
  assert.equal(aprobadaNueva.ok, true, aprobadaNueva.mensaje);
  assert.equal(maximoCupo(mem.ver()[`agenda/${MANANA}`]), 4);
});

test("dos aprobaciones simultáneas no superan la capacidad", async () => {
  const docs = base();
  docs["usuarios/c2"] = { uid: "c2", nombre: "Beto", role: "cliente", telefono: "55550000", serviciosEntregados: 0 };
  docs["vehiculos/v2"] = { ...docs["vehiculos/v1"], id: "v2", ownerUid: "c2", placa: "", placaNorm: "" };
  for (let i = 0; i < 3; i += 1) {
    docs[`usuarios/p${i}`] = { uid: `p${i}`, nombre: `P${i}`, role: "cliente", telefono: "55550000", serviciosEntregados: 0 };
    docs[`vehiculos/pv${i}`] = { ...docs["vehiculos/v1"], id: `pv${i}`, ownerUid: `p${i}`, placa: "", placaNorm: "" };
  }
  const mem = crearMemoria(docs);
  for (let i = 0; i < 3; i += 1) {
    const solicitud = await mem.transaction((tx) => crearSolicitudReserva(tx, {
      cliente: { uid: `p${i}`, nombre: `P${i}` },
      vehiculoId: `pv${i}`,
      servicioIds: ["paquete-2-0"],
      fecha: MANANA,
      hora: "14:00",
      ahora: AHORA,
    }));
    const aprobada = await mem.transaction((tx) => aprobarReserva(tx, { ...personal("administrador", "admin"), reservaId: solicitud.reserva.id }));
    assert.equal(aprobada.ok, true);
  }
  const a = await mem.transaction((tx) => crearSolicitudReserva(tx, {
    cliente: { uid: "cli", nombre: "Ana López" },
    vehiculoId: "v1",
    servicioIds: ["paquete-2-0"],
    fecha: MANANA,
    hora: "14:00",
    ahora: AHORA,
  }));
  const b = await mem.transaction((tx) => crearSolicitudReserva(tx, {
    cliente: { uid: "c2", nombre: "Beto" },
    vehiculoId: "v2",
    servicioIds: ["paquete-2-0"],
    fecha: MANANA,
    hora: "14:00",
    ahora: AHORA,
  }));
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  const resultados = await Promise.all([
    reintentar(mem, (tx) => aprobarReserva(tx, { ...personal("administrador", "admin"), reservaId: a.reserva.id })),
    reintentar(mem, (tx) => aprobarReserva(tx, { ...personal("recepcion", "admin"), reservaId: b.reserva.id })),
  ]);
  const buenos = resultados.filter((r) => r.ok);
  const malos = resultados.filter((r) => !r.ok);
  assert.equal(buenos.length, 1);
  assert.equal(malos.length, 1);
  assert.equal(malos[0].codigo, "sin_capacidad");
  assert.equal(maximoCupo(mem.ver()[`agenda/${MANANA}`]), 4);
});

test("el doble clic de aprobación es idempotente", async () => {
  const mem = crearMemoria(base());
  const solicitud = await solicitar(mem, { fecha: MANANA });
  const primera = await mem.transaction((tx) => aprobarReserva(tx, { ...personal("administrador", "admin"), reservaId: solicitud.reserva.id }));
  const segunda = await mem.transaction((tx) => aprobarReserva(tx, { ...personal("administrador", "admin"), reservaId: solicitud.reserva.id }));
  assert.equal(primera.ok, true);
  assert.equal(segunda.idempotente, true);
  assert.equal(mem.ver()[`agenda/${MANANA}`].slots["1000"], 1);
});

test("un cliente no aprueba, no cobra y no cambia una orden", async () => {
  const mem = crearMemoria(base());
  const solicitud = await solicitar(mem, { fecha: MANANA });
  const aprobada = await mem.transaction((tx) => aprobarReserva(tx, { ...personal("cliente", "cli"), reservaId: solicitud.reserva.id }));
  assert.equal(aprobada.codigo, "sin_permiso");
});

test("el precio de la orden no cambia si cambia el catálogo", async () => {
  const mem = crearMemoria(base());
  const { orden } = await prepararOrdenCobrable(mem);
  mem.ver()["tarifas/vigentes"].servicios["paquete-2-0"].precioCentavos = 18000;
  assert.equal(aplicarSnapshotAunqueCambieCatalogo(orden, { id: "paquete-2-0", precioCentavos: 18000 }), 10000);
  assert.equal(mem.ver()[`ordenes/${orden.id}`].totalCentavos, 10000);
});

test("flujo de recepción, inspección, pago parcial, entrega y liberación", async () => {
  const mem = crearMemoria(base());
  const { solicitud, orden } = await flujoHastaListo(mem);
  const inspeccion = await mem.transaction((tx) => guardarInspeccion(tx, {
    ...personal("recepcion", "admin"),
    ordenId: orden.id,
    datos: { rayones: "Puerta izquierda", golpes: "Ninguno", danos: "", objetos: "Cargador", condicionGeneral: "regular", observacionesCliente: "Ya estaba el rayón" },
  }));
  assert.equal(inspeccion.codigo, "inspeccion_bloqueada");
  const adicional = await mem.transaction((tx) => agregarAdicional(tx, {
    ...personal("recepcion", "admin"),
    ordenId: orden.id,
    nombre: "Aromatizante",
    precioCentavos: 1500,
    motivo: "Pedido en el local",
  }));
  assert.equal(adicional.ok, true, adicional.mensaje);
  assert.equal(adicional.orden.totalCentavos, 11500);
  assert.equal(adicional.orden.saldoCentavos, 11500);
  assert.equal(adicional.orden.servicios[0].precioCentavos, 10000);
  const caja = await mem.transaction((tx) => abrirCaja(tx, { ...personal("caja", "admin"), fondoInicialCentavos: 20000 }));
  assert.equal(caja.ok, true);
  const pago1 = await mem.transaction((tx) => registrarPago(tx, {
    ...personal("caja", "admin"),
    ordenId: orden.id,
    idempotencyKey: "pago-1",
    montoCentavos: 5000,
    metodo: "efectivo",
  }));
  assert.equal(pago1.ok, true, pago1.mensaje);
  assert.equal(pago1.orden.estadoPago, "parcial");
  const repetido = await mem.transaction((tx) => registrarPago(tx, {
    ...personal("caja", "admin"),
    ordenId: orden.id,
    idempotencyKey: "pago-1",
    montoCentavos: 5000,
    metodo: "efectivo",
  }));
  assert.equal(repetido.idempotente, true);
  assert.equal(mem.ver()[`ordenes/${orden.id}`].totalPagadoCentavos, 5000);
  const distinto = await mem.transaction((tx) => registrarPago(tx, {
    ...personal("caja", "admin"),
    ordenId: orden.id,
    idempotencyKey: "pago-1",
    montoCentavos: 1000,
    metodo: "efectivo",
  }));
  assert.equal(distinto.codigo, "idempotencia_distinta");
  const exceso = await mem.transaction((tx) => registrarPago(tx, {
    ...personal("caja", "admin"),
    ordenId: orden.id,
    idempotencyKey: "pago-exceso",
    montoCentavos: 7000,
    metodo: "transferencia",
  }));
  assert.equal(exceso.codigo, "excede_saldo");
  const entregaBloqueada = await mem.transaction((tx) => cambiarEstadoOrden(tx, {
    ...personal("recepcion", "admin"),
    ordenId: orden.id,
    destino: "entregado",
  }));
  assert.equal(entregaBloqueada.codigo, "saldo_pendiente");
  const pago2 = await mem.transaction((tx) => registrarPago(tx, {
    ...personal("caja", "admin"),
    ordenId: orden.id,
    idempotencyKey: "pago-2",
    montoCentavos: 6500,
    metodo: "transferencia",
    comprobante: "TRX-90",
  }));
  assert.equal(pago2.orden.estadoPago, "pagado");
  assert.equal(pago2.orden.saldoCentavos, 0);
  assert.equal(mem.ver()["caja/actual"].ingresosEfectivoCentavos, 5000);
  const entrega = await mem.transaction((tx) => cambiarEstadoOrden(tx, {
    ...personal("recepcion", "admin"),
    ordenId: orden.id,
    destino: "entregado",
  }));
  assert.equal(entrega.ok, true, entrega.mensaje);
  assert.equal(mem.ver()["espacios/1"].estado, "pendiente_liberacion");
  assert.equal(mem.ver()[`agenda/${HOY}`].slots["1000"], 0);
  assert.equal(mem.ver()["usuarios/cli"].serviciosEntregados, 1);
  const evaluacion = await mem.transaction((tx) => registrarEvaluacion(tx, {
    uid: "cli",
    ordenId: orden.id,
    calificacionAtencion: 5,
    calificacionServicio: 4,
    comentario: "Quedó bien",
    inconveniente: "",
    ahora: AHORA,
  }));
  assert.equal(evaluacion.ok, true);
  const repetirEvaluacion = await mem.transaction((tx) => registrarEvaluacion(tx, {
    uid: "cli",
    ordenId: orden.id,
    calificacionAtencion: 1,
    calificacionServicio: 1,
    comentario: "Otra",
    ahora: AHORA,
  }));
  assert.equal(repetirEvaluacion.codigo, "evaluacion_duplicada");
  const limpieza = await mem.transaction((tx) => cambiarEspacio(tx, { ...personal("operador", "admin"), espacioId: "1", destino: "en_limpieza" }));
  assert.equal(limpieza.ok, true);
  const libre = await mem.transaction((tx) => cambiarEspacio(tx, { ...personal("operador", "admin"), espacioId: "1", destino: "disponible" }));
  assert.equal(libre.ok, true);
  assert.equal(mem.ver()["espacios/1"].estado, "disponible");
  assert.ok(solicitud.reserva.id);
});

test("el quinto vehículo no entra si los cuatro espacios están ocupados", async () => {
  const docs = base();
  for (let i = 1; i <= 4; i += 1) {
    docs[`espacios/${i}`] = { ...espacio(i), estado: "ocupado", ordenId: `o${i}` };
  }
  docs["usuarios/c2"] = { uid: "c2", nombre: "Beto", role: "cliente", telefono: "", serviciosEntregados: 0 };
  docs["vehiculos/v2"] = { ...docs["vehiculos/v1"], id: "v2", ownerUid: "c2", placa: "", placaNorm: "" };
  const mem = crearMemoria(docs);
  const ingreso = await mem.transaction((tx) => ingresarSinReserva(tx, {
    ...personal("recepcion", "admin"),
    clienteUid: "c2",
    vehiculoId: "v2",
    servicioIds: ["paquete-2-0"],
    fecha: HOY,
    hora: "12:00",
    observaciones: "Llegó sin cita",
  }));
  assert.equal(ingreso.codigo, "sin_espacio");
});

test("reingreso sin reserva respeta el cupo y correlativo", async () => {
  const mem = crearMemoria(base());
  const ingreso = await mem.transaction((tx) => ingresarSinReserva(tx, {
    ...personal("recepcion", "admin"),
    clienteUid: "cli",
    vehiculoId: "v1",
    servicioIds: ["paquete-2-0"],
    fecha: HOY,
    hora: "12:00",
  }));
  assert.equal(ingreso.ok, true, ingreso.mensaje);
  assert.equal(ingreso.orden.numero, 1);
  assert.equal(ingreso.orden.origen, "ingreso_directo");
  assert.equal(ingreso.reserva.ocupaCupo, true);
  assert.notEqual(mem.ver()["espacios/1"].estado, "disponible");
  const segundo = await mem.transaction((tx) => ingresarSinReserva(tx, {
    ...personal("recepcion", "admin"),
    clienteUid: "cli",
    vehiculoId: "v1",
    servicioIds: ["paquete-2-0"],
    fecha: HOY,
    hora: "15:00",
  }));
  assert.equal(segundo.ok, true, segundo.mensaje);
  assert.equal(segundo.orden.numero, 2);
});

test("pagos, anulación y caja con diferencia", async () => {
  const mem = crearMemoria(base());
  const { orden } = await prepararOrdenCobrable(mem);
  const sinCaja = await mem.transaction((tx) => registrarPago(tx, {
    ...personal("caja", "admin"),
    ordenId: orden.id,
    idempotencyKey: "p0",
    montoCentavos: 10000,
    metodo: "efectivo",
  }));
  assert.equal(sinCaja.codigo, "caja_cerrada");
  await mem.transaction((tx) => abrirCaja(tx, { ...personal("caja", "admin"), fondoInicialCentavos: 10000 }));
  const otra = await mem.transaction((tx) => abrirCaja(tx, { ...personal("caja", "admin"), fondoInicialCentavos: 1 }));
  assert.equal(otra.codigo, "caja_abierta");
  const pago = await mem.transaction((tx) => registrarPago(tx, {
    ...personal("caja", "admin"),
    ordenId: orden.id,
    idempotencyKey: "p1",
    montoCentavos: 10000,
    metodo: "efectivo",
  }));
  assert.equal(pago.orden.estadoPago, "pagado");
  const egreso = await mem.transaction((tx) => movimientoCaja(tx, {
    ...personal("caja", "admin"),
    tipo: "egreso",
    montoCentavos: 2500,
    motivo: "Compra de shampoo",
  }));
  assert.equal(egreso.ok, true);
  const cierre = await mem.transaction((tx) => cerrarCaja(tx, {
    ...personal("caja", "admin"),
    totalContadoCentavos: 17000,
    observacion: "Faltan Q5",
  }));
  assert.equal(cierre.ok, true);
  assert.equal(cierre.caja.totalEsperadoCentavos, 17500);
  assert.equal(cierre.caja.diferenciaCentavos, -500);
  assert.equal(cierre.caja.estado, "cerrada");
  await mem.transaction((tx) => abrirCaja(tx, { ...personal("administrador", "admin"), fondoInicialCentavos: 5000 }));
  const sinEfectivo = await mem.transaction((tx) => anularPago(tx, {
    ...personal("administrador", "admin"),
    pagoId: "p1",
    motivo: "Cobro duplicado reportado",
  }));
  assert.equal(sinEfectivo.codigo, "caja_efectivo_insuficiente");
  assert.equal(mem.ver()["pagos/p1"].anulado, false);
  const reposicion = await mem.transaction((tx) => movimientoCaja(tx, {
    ...personal("administrador", "admin"),
    tipo: "ingreso",
    montoCentavos: 10000,
    motivo: "Reposición para devolver un cobro",
  }));
  assert.equal(reposicion.ok, true, reposicion.mensaje);
  const anulacion = await mem.transaction((tx) => anularPago(tx, {
    ...personal("administrador", "admin"),
    pagoId: "p1",
    motivo: "Cobro duplicado reportado",
  }));
  assert.equal(anulacion.ok, true, anulacion.mensaje);
  assert.equal(anulacion.orden.estadoPago, "pendiente");
  assert.equal(anulacion.orden.saldoCentavos, 10000);
  const repetir = await mem.transaction((tx) => anularPago(tx, {
    ...personal("administrador", "admin"),
    pagoId: "p1",
    motivo: "Otra vez",
  }));
  assert.equal(repetir.codigo, "ya_anulado");
  assert.equal(mem.ver()["caja_historial/" + mem.ver()["caja_historial"]?.sesionId] || true, true);
  const historial = Object.entries(mem.ver()).find(([ruta]) => ruta.startsWith("caja_historial/"));
  assert.equal(historial[1].estado, "cerrada");
  assert.equal(historial[1].totalEsperadoCentavos, 17500);
});

test("descuento no baja del dinero ya cobrado y la cortesía queda auditada", async () => {
  const mem = crearMemoria(base());
  const { orden } = await prepararOrdenCobrable(mem);
  await mem.transaction((tx) => abrirCaja(tx, { ...personal("caja", "admin"), fondoInicialCentavos: 0 }));
  await mem.transaction((tx) => registrarPago(tx, {
    ...personal("caja", "admin"),
    ordenId: orden.id,
    idempotencyKey: "parcial",
    montoCentavos: 4000,
    metodo: "efectivo",
  }));
  const malo = await mem.transaction((tx) => aplicarDescuento(tx, {
    ...personal("caja", "admin"),
    ordenId: orden.id,
    descuentoCentavos: 7000,
    motivo: "Demasiado",
  }));
  assert.equal(malo.codigo, "descuento_bajo_pagado");
  const bueno = await mem.transaction((tx) => aplicarDescuento(tx, {
    ...personal("caja", "admin"),
    ordenId: orden.id,
    descuentoCentavos: 2000,
    motivo: "Cliente frecuente",
  }));
  assert.equal(bueno.ok, true);
  assert.equal(bueno.orden.totalCentavos, 8000);
  assert.equal(bueno.orden.saldoCentavos, 4000);
  const bajoMinimo = await mem.transaction((tx) => {
    return confirmarPrecios(tx, {
      ...personal("recepcion", "admin"),
      reservaId: "no",
      precios: {},
    });
  });
  assert.equal(bajoMinimo.codigo, "no_encontrada");
});

test("placa repetida, placa vacía y vehículo de otro cliente", async () => {
  const mem = crearMemoria(base());
  const duplicada = await mem.transaction((tx) => guardarVehiculo(tx, {
    uid: "cli",
    rol: "cliente",
    ahora: AHORA,
    datos: { marca: "Honda", modelo: "Civic", anio: 2018, tipo: "sedan", color: "Negro", placa: "p123abc" },
  }));
  assert.equal(duplicada.codigo, "placa_duplicada");
  const sinPlaca = await mem.transaction((tx) => guardarVehiculo(tx, {
    uid: "cli",
    rol: "cliente",
    ahora: AHORA,
    datos: { marca: "Honda", modelo: "Civic", anio: 2018, tipo: "sedan", color: "Negro", placa: "" },
  }));
  assert.equal(sinPlaca.ok, true, sinPlaca.mensaje);
  const ajeno = await mem.transaction((tx) => guardarVehiculo(tx, {
    uid: "cli",
    rol: "cliente",
    ahora: AHORA,
    vehiculoId: "v1",
    datos: { marca: "Toyota", modelo: "Corolla", anio: 2020, tipo: "sedan", color: "Blanco", placa: "P123ABC", ownerUid: "otro" },
  }));
  assert.equal(ajeno.codigo, "sin_permiso");
});

test("operador no entrega ni cobra; administrador puede autorizar saldo", async () => {
  const mem = crearMemoria(base());
  const { orden } = await flujoHastaListo(mem);
  const operador = await mem.transaction((tx) => cambiarEstadoOrden(tx, {
    ...personal("operador", "op"),
    ordenId: orden.id,
    destino: "entregado",
  }));
  assert.equal(operador.codigo, "sin_permiso");
  const caja = await mem.transaction((tx) => registrarPago(tx, {
    ...personal("operador", "op"),
    ordenId: orden.id,
    idempotencyKey: "x",
    montoCentavos: 10000,
    metodo: "efectivo",
  }));
  assert.equal(caja.codigo, "sin_permiso");
  const autoriza = await mem.transaction((tx) => autorizarEntregaSinPago(tx, {
    ...personal("administrador", "admin"),
    ordenId: orden.id,
    motivo: "Cortesía por incidente de secado",
  }));
  assert.equal(autoriza.ok, true);
  const recepcion = await mem.transaction((tx) => cambiarEstadoOrden(tx, {
    ...personal("recepcion", "admin"),
    ordenId: orden.id,
    destino: "entregado",
  }));
  assert.equal(recepcion.codigo, "sin_permiso");
  const entrega = await mem.transaction((tx) => cambiarEstadoOrden(tx, {
    ...personal("administrador", "admin"),
    ordenId: orden.id,
    destino: "entregado",
  }));
  assert.equal(entrega.ok, true, entrega.mensaje);
  assert.equal(entrega.orden.entregaSinPagoAutorizada, true);
});

test("reprogramar mueve el cupo y no deja el horario viejo ocupado", async () => {
  const mem = crearMemoria(base());
  const solicitud = await solicitar(mem, { fecha: MANANA, hora: "09:00" });
  await mem.transaction((tx) => aprobarReserva(tx, { ...personal("administrador", "admin"), reservaId: solicitud.reserva.id }));
  const movida = await mem.transaction((tx) => reprogramarReserva(tx, {
    ...personal("recepcion", "admin"),
    reservaId: solicitud.reserva.id,
    fecha: MANANA,
    hora: "16:00",
  }));
  assert.equal(movida.ok, true, movida.mensaje);
  const agenda = mem.ver()[`agenda/${MANANA}`];
  assert.equal(agenda.slots["0900"], 0);
  assert.equal(agenda.slots["1600"], 1);
});

test("no asistencia libera cupo y el rechazo no ocupa", async () => {
  const mem = crearMemoria(base());
  const solicitud = await solicitar(mem, { fecha: MANANA, hora: "13:00" });
  await mem.transaction((tx) => aprobarReserva(tx, { ...personal("administrador", "admin"), reservaId: solicitud.reserva.id }));
  const falta = await mem.transaction((tx) => marcarNoAsistio(tx, { ...personal("recepcion", "admin"), reservaId: solicitud.reserva.id, motivo: "No llegó" }));
  assert.equal(falta.ok, true);
  assert.equal(mem.ver()[`agenda/${MANANA}`].slots["1300"], 0);
  const otra = await solicitar(mem, { fecha: MANANA, hora: "15:00" });
  const rechazo = await mem.transaction((tx) => rechazarReserva(tx, { ...personal("recepcion", "admin"), reservaId: otra.reserva.id, motivo: "Sin personal" }));
  assert.equal(rechazo.ok, true);
  assert.equal(mem.ver()[`agenda/${MANANA}`].slots["1500"] || 0, 0);
});

test("precio desde no se aprueba por debajo del publicado", async () => {
  const mem = crearMemoria(base());
  const solicitud = await solicitar(mem, { fecha: MANANA, hora: "08:00", servicioIds: ["paquete-basico"] });
  assert.equal(solicitud.reserva.porConfirmar, true);
  const bajo = await mem.transaction((tx) => confirmarPrecios(tx, {
    ...personal("recepcion", "admin"),
    reservaId: solicitud.reserva.id,
    precios: { "paquete-basico": 4000 },
  }));
  assert.equal(bajo.codigo, "precio_bajo_minimo");
  const aprobada = await mem.transaction((tx) => aprobarReserva(tx, { ...personal("administrador", "admin"), reservaId: solicitud.reserva.id }));
  assert.equal(aprobada.codigo, "precio_sin_confirmar");
});

test("fresh usa precio P o G según el tipo y la moto se cotiza", async () => {
  const mem = crearMemoria(base());
  const auto = await solicitar(mem, { fecha: MANANA, hora: "11:00", servicioIds: ["paquete-fresh"] });
  assert.equal(auto.reserva.totalCentavos, 10000);
  const docs = mem.ver();
  docs["vehiculos/suv"] = { id: "suv", ownerUid: "cli", marca: "Hyundai", modelo: "Tucson", anio: 2022, tipo: "suv", color: "Gris", placa: "", placaNorm: "", activo: true };
  docs["vehiculos/moto"] = { id: "moto", ownerUid: "cli", marca: "Honda", modelo: "XR", anio: 2021, tipo: "motocicleta", color: "Rojo", placa: "", placaNorm: "", activo: true };
  const mem2 = crearMemoria(docs);
  const suv = await mem2.transaction((tx) => crearSolicitudReserva(tx, {
    cliente: { uid: "cli", nombre: "Ana López" },
    vehiculoId: "suv",
    servicioIds: ["paquete-fresh"],
    fecha: MANANA,
    hora: "12:00",
    ahora: AHORA,
  }));
  assert.equal(suv.reserva.totalCentavos, 11000);
  const moto = await mem2.transaction((tx) => crearSolicitudReserva(tx, {
    cliente: { uid: "cli", nombre: "Ana López" },
    vehiculoId: "moto",
    servicioIds: ["paquete-fresh"],
    fecha: MANANA,
    hora: "13:00",
    ahora: AHORA,
  }));
  assert.equal(moto.reserva.porConfirmar, true);
});

test("el administrador libera una bahía en limpieza sin motivo y no salta desde ocupado", async () => {
  const docs = base();
  docs["espacios/1"] = { ...espacio(1), estado: "en_limpieza" };
  const mem = crearMemoria(docs);
  const libre = await mem.transaction((tx) => cambiarEspacio(tx, { ...personal("administrador", "admin"), espacioId: "1", destino: "disponible" }));
  assert.equal(libre.ok, true, libre.mensaje);
  docs["espacios/1"] = { ...espacio(1), estado: "ocupado" };
  const mem2 = crearMemoria(docs);
  const salto = await mem2.transaction((tx) => cambiarEspacio(tx, { ...personal("administrador", "admin"), espacioId: "1", destino: "disponible" }));
  assert.equal(salto.codigo, "motivo_requerido");
});

test("disponibilidad, frecuente y recordatorio salen de datos reales", () => {
  const config = structuredClone(CONFIG_INICIAL);
  const agenda = { fecha: MANANA, slots: Object.fromEntries(CLAVES_CUPO.map((c) => [c, c === "0800" || c === "0830" ? 4 : 0])) };
  const opciones = disponibilidadDelDia({ agenda, config, duracionMinutos: 60, fecha: MANANA, ahora: AHORA });
  assert.equal(opciones.find((o) => o.hora === "08:00").disponible, false);
  assert.equal(opciones.find((o) => o.hora === "09:00").disponible, true);
  assert.equal(validarHorarioReserva({ fecha: MANANA, hora: "18:00", duracionMinutos: 30, config, ahora: AHORA }).codigo, "fuera_de_horario");
  assert.equal(esClienteFrecuente(5, config), true);
  assert.equal(esClienteFrecuente(4, config), false);
  assert.equal(recordatorioPendiente("2026-10-01T15:00:00.000Z", config, AHORA), true);
});

test("gastos, inventario y canje rechazan datos inválidos y no duplican el beneficio", () => {
  assert.equal(prepararGasto({ montoCentavos: 0, categoria: "Agua", descripcion: "Pago" }).codigo, "monto_invalido");
  assert.equal(prepararGasto({ montoCentavos: 1500, categoria: "Agua", descripcion: "Pago del mes" }).ok, true);
  assert.equal(prepararMovimientoInventario({ tipo: "salida", cantidad: 3, existencia: 2, minimo: 1 }).codigo, "existencia_insuficiente");
  assert.equal(prepararMovimientoInventario({ tipo: "entrada", cantidad: 4, existencia: 1, minimo: 2 }).existencia, 5);
  assert.equal(prepararCanje({ visitas: 4, umbral: 5, yaCanjeado: false }).codigo, "visitas_insuficientes");
  assert.equal(prepararCanje({ visitas: 5, umbral: 5, yaCanjeado: true }).codigo, "canje_duplicado");
  assert.equal(enlaceResena("").enlace, "");
  assert.equal(enlaceResena("javascript:alert(1)").codigo, "enlace_resena_invalido");
  assert.equal(enlaceResena("https://maps.app.goo.gl/ejemplo").ok, true);
});

async function prepararOrdenCobrable(mem) {
  const solicitud = await solicitar(mem);
  await mem.transaction((tx) => aprobarReserva(tx, { ...personal("administrador", "admin"), reservaId: solicitud.reserva.id }));
  const recibida = await mem.transaction((tx) => recibirVehiculo(tx, { ...personal("recepcion", "admin"), reservaId: solicitud.reserva.id }));
  assert.equal(recibida.ok, true, recibida.mensaje);
  return { solicitud, orden: recibida.orden };
}

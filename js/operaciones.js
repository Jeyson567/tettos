import {
  fallo,
  exito,
  puede,
  agendaVacia,
  validarHorarioReserva,
  construirLineas,
  totalesDeLineas,
  calcularCupon,
  idBloqueoReserva,
  confirmarPreciosReserva,
  prepararAprobacion,
  prepararRechazo,
  prepararLiberacion,
  prepararReprogramacion,
  elegirEspacio,
  prepararOrdenNueva,
  prepararTransicion,
  prepararAutorizacionSinPago,
  prepararInspeccion,
  prepararAdicional,
  prepararDescuento,
  prepararPago,
  prepararAnulacionPago,
  prepararAperturaCaja,
  prepararMovimientoCaja,
  prepararCierreCaja,
  prepararEvaluacion,
  validarVehiculo,
  validarConfigOperativa,
  validarNuevaCapacidad,
  transicionEspacio,
  resumenVehiculo,
  crearEvento,
  crearAuditoria,
  crearNotificacion,
  sumarMetricaIngreso,
  fechaGuatemala,
  mesGuatemala,
  numeroOrden,
  texto,
  esPersonal,
  ESTABLECIMIENTO_ID,
  prepararGasto,
  prepararMovimientoInventario,
  prepararCanje,
  enlaceResena,
} from "./domain.js";
import { tarifaDesdeServicios, servicioDesdeTarifa } from "./catalogo.js";

function nid() {
  return crypto.randomUUID();
}

function guardar(tx, path, data) {
  tx.set(path, data);
}

async function leerTarifaComoCatalogo(tx, ids) {
  const tarifa = await tx.get("tarifas/vigentes");
  if (!tarifa) return { error: fallo("datos_incompletos") };
  const servicios = [];
  for (const id of ids) {
    const servicio = servicioDesdeTarifa(id, tarifa);
    if (!servicio) return { error: fallo("servicio_inactivo") };
    servicios.push(servicio);
  }
  return { tarifa, servicios };
}

export async function crearSolicitudReserva(tx, ctx) {
  const config = await tx.get("config/negocio");
  const vehiculo = await tx.get(`vehiculos/${ctx.vehiculoId}`);
  const leido = await leerTarifaComoCatalogo(tx, ctx.servicioIds || []);
  if (!vehiculo || vehiculo.ownerUid !== ctx.cliente.uid || vehiculo.activo === false) return fallo("sin_permiso");
  if (leido.error) return leido.error;
  const armado = construirLineas(leido.servicios, ctx.servicioIds, vehiculo.tipo);
  if (!armado.ok) return armado;
  const horario = validarHorarioReserva({
    fecha: ctx.fecha,
    hora: ctx.hora,
    duracionMinutos: armado.duracionMinutos,
    config,
    ahora: ctx.ahora,
  });
  if (!horario.ok) return horario;
  const agenda = await tx.get(`agenda/${ctx.fecha}`);
  const cupo = agenda || agendaVacia(ctx.fecha);
  for (const slot of horario.slots) {
    if ((cupo.slots[slot] || 0) >= config.capacidadSimultanea) return fallo("sin_capacidad");
  }
  const bloqueoId = idBloqueoReserva({
    clienteUid: ctx.cliente.uid,
    vehiculoId: vehiculo.id || ctx.vehiculoId,
    fecha: ctx.fecha,
    hora: ctx.hora,
  });
  const bloqueo = await tx.get(`bloqueos/${bloqueoId}`);
  if (bloqueo && bloqueo.liberado !== true) return fallo("duplicada");
  let descuento = 0;
  let promocion = null;
  let porConfirmar = armado.lineas.some((l) => l.porConfirmar);
  const subtotalPrevio = porConfirmar ? null : armado.lineas.reduce((s, l) => s + l.precioCentavos, 0);
  if (ctx.cuponCodigo) {
    const codigo = String(ctx.cuponCodigo).trim().toUpperCase();
    const vinculo = await tx.get(`cupones/${codigo}`);
    promocion = vinculo ? await tx.get(`promociones/${vinculo.promocionId}`) : null;
    if (promocion) promocion = { ...promocion, id: vinculo.promocionId };
    const calc = calcularCupon(promocion, subtotalPrevio, ctx.ahora, promocion?.usos || 0);
    if (!calc.ok) return calc;
    descuento = calc.descuentoCentavos;
  }
  const tot = totalesDeLineas(armado.lineas, descuento);
  if (!tot.ok) return tot;
  const id = ctx.id || nid();
  const reserva = {
    id,
    establecimientoId: ESTABLECIMIENTO_ID,
    clienteUid: ctx.cliente.uid,
    clienteNombre: ctx.cliente.nombre,
    clienteTelefono: ctx.cliente.telefono || "",
    vehiculoId: ctx.vehiculoId,
    vehiculoResumen: resumenVehiculo(vehiculo),
    servicios: armado.lineas,
    fecha: ctx.fecha,
    hora: ctx.hora,
    slots: horario.slots,
    inicioMinutos: horario.inicioMinutos,
    finMinutos: horario.finMinutos,
    duracionMinutos: armado.duracionMinutos,
    horaClave: horario.slots[0],
    bloqueoId,
    porConfirmar: tot.porConfirmar,
    subtotalCentavos: tot.subtotalCentavos,
    descuentoCentavos: tot.descuentoCentavos,
    totalCentavos: tot.totalCentavos,
    promocionId: promocion?.id || null,
    cuponCodigo: promocion ? String(ctx.cuponCodigo).trim().toUpperCase() : "",
    estado: "pendiente_aprobacion",
    ocupaCupo: false,
    observaciones: texto(ctx.observaciones, 500),
    ordenId: null,
    espacioId: null,
    motivoRechazo: "",
    motivoCancelacion: "",
    origen: "solicitud_cliente",
    creadaEn: ctx.ahora.toISOString(),
    actualizadaEn: ctx.ahora.toISOString(),
  };
  const evento = crearEvento({
    id: nid(),
    entidad: "reserva",
    entidadId: id,
    clienteUid: ctx.cliente.uid,
    accion: "solicitud_recibida",
    resumen: "El cliente envió la solicitud.",
    uid: ctx.cliente.uid,
    ahora: ctx.ahora,
  });
  const avisoCliente = crearNotificacion({
    id: nid(),
    destinatarioUid: ctx.cliente.uid,
    tipo: "solicitud_recibida",
    titulo: "Solicitud recibida",
    cuerpo: "Su solicitud está pendiente de aprobación. Aún no es una reserva confirmada.",
    entidad: "reserva",
    entidadId: id,
    ahora: ctx.ahora,
  });
  const avisoLocal = crearNotificacion({
    id: nid(),
    destinatarioUid: "personal",
    tipo: "solicitud_recibida",
    titulo: "Nueva solicitud",
    cuerpo: `${reserva.clienteNombre} solicitó ${reserva.fecha} ${reserva.hora}.`,
    entidad: "reserva",
    entidadId: id,
    ahora: ctx.ahora,
  });
  guardar(tx, `reservas/${id}`, reserva);
  guardar(tx, `bloqueos/${bloqueoId}`, {
    reservaId: id,
    clienteUid: ctx.cliente.uid,
    vehiculoId: ctx.vehiculoId,
    fecha: ctx.fecha,
    hora: ctx.hora,
    liberado: false,
  });
  guardar(tx, `eventos/${evento.id}`, evento);
  guardar(tx, `notificaciones/${avisoCliente.id}`, avisoCliente);
  guardar(tx, `notificaciones/${avisoLocal.id}`, avisoLocal);
  return exito({ reserva, bloqueoId });
}

export async function confirmarPrecios(tx, ctx) {
  if (!puede(ctx.rol, "reservas.gestionar")) return fallo("sin_permiso");
  const reserva = await tx.get(`reservas/${ctx.reservaId}`);
  if (!reserva) return fallo("no_encontrada");
  const confirmado = confirmarPreciosReserva(reserva, ctx.precios, ctx.motivoCortesia);
  if (!confirmado.ok) return confirmado;
  const siguiente = {
    ...reserva,
    ...confirmado,
    servicios: confirmado.servicios,
    actualizadaEn: ctx.ahora.toISOString(),
  };
  delete siguiente.ok;
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "confirmar_precios",
    entidad: "reserva",
    entidadId: reserva.id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: "Se confirmaron precios de la solicitud.",
    ahora: ctx.ahora,
  });
  guardar(tx, `reservas/${reserva.id}`, siguiente);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return exito({ reserva: siguiente });
}

export async function aprobarReserva(tx, ctx) {
  if (!puede(ctx.rol, "reservas.gestionar")) return fallo("sin_permiso");
  const reserva = await tx.get(`reservas/${ctx.reservaId}`);
  const config = await tx.get("config/negocio");
  if (!reserva) return fallo("no_encontrada");
  const agendaExistente = await tx.get(`agenda/${reserva.fecha}`);
  let promocion = null;
  if (reserva.promocionId && reserva.estado === "pendiente_aprobacion") {
    promocion = await tx.get(`promociones/${reserva.promocionId}`);
  }
  if (reserva.estado === "aprobada" && reserva.ocupaCupo === true) return exito({ idempotente: true, reserva });
  if (promocion && reserva.cuponCodigo) {
    const calc = calcularCupon(promocion, reserva.subtotalCentavos, ctx.ahora, promocion.usos || 0);
    if (!calc.ok) return calc;
    if (calc.descuentoCentavos !== reserva.descuentoCentavos) return fallo("promocion_no_aplicable");
  }
  const resultado = prepararAprobacion({
    reserva,
    agenda: agendaExistente,
    config,
    ahora: ctx.ahora,
  });
  if (!resultado.ok || resultado.idempotente) return resultado;
  const evento = crearEvento({
    id: nid(),
    entidad: "reserva",
    entidadId: reserva.id,
    clienteUid: reserva.clienteUid,
    accion: "reserva_aprobada",
    resumen: `Reserva aprobada para ${reserva.fecha} ${reserva.hora}.`,
    uid: ctx.uid,
    ahora: ctx.ahora,
  });
  const aviso = crearNotificacion({
    id: nid(),
    destinatarioUid: reserva.clienteUid,
    tipo: "reserva_aprobada",
    titulo: "Reserva aprobada",
    cuerpo: `Su reserva quedó confirmada para el ${reserva.fecha} a las ${reserva.hora}.`,
    entidad: "reserva",
    entidadId: reserva.id,
    ahora: ctx.ahora,
  });
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "aprobar_reserva",
    entidad: "reserva",
    entidadId: reserva.id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: `Aprobó la reserva ${reserva.fecha} ${reserva.hora}.`,
    ahora: ctx.ahora,
  });
  guardar(tx, `reservas/${reserva.id}`, resultado.reserva);
  guardar(tx, `agenda/${reserva.fecha}`, resultado.agenda);
  guardar(tx, `eventos/${evento.id}`, evento);
  guardar(tx, `notificaciones/${aviso.id}`, aviso);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  if (promocion) {
    guardar(tx, `promociones/${promocion.id}`, { ...promocion, usos: (promocion.usos || 0) + 1 });
  }
  return resultado;
}

export async function rechazarReserva(tx, ctx) {
  if (!puede(ctx.rol, "reservas.gestionar")) return fallo("sin_permiso");
  const reserva = await tx.get(`reservas/${ctx.reservaId}`);
  if (!reserva) return fallo("no_encontrada");
  const bloqueoId = idBloqueoReserva(reserva);
  const bloqueo = await tx.get(`bloqueos/${bloqueoId}`);
  const resultado = prepararRechazo({ reserva, motivo: ctx.motivo, ahora: ctx.ahora });
  if (!resultado.ok || resultado.idempotente) return resultado;
  const aviso = crearNotificacion({
    id: nid(),
    destinatarioUid: reserva.clienteUid,
    tipo: "reserva_rechazada",
    titulo: "Solicitud no aprobada",
    cuerpo: resultado.reserva.motivoRechazo,
    entidad: "reserva",
    entidadId: reserva.id,
    ahora: ctx.ahora,
  });
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "rechazar_reserva",
    entidad: "reserva",
    entidadId: reserva.id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: resultado.reserva.motivoRechazo,
    ahora: ctx.ahora,
  });
  guardar(tx, `reservas/${reserva.id}`, resultado.reserva);
  if (bloqueo) guardar(tx, `bloqueos/${bloqueoId}`, { ...bloqueo, liberado: true });
  guardar(tx, `notificaciones/${aviso.id}`, aviso);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return resultado;
}

async function liberarReserva(tx, ctx, estado) {
  const reserva = await tx.get(`reservas/${ctx.reservaId}`);
  if (!reserva) return fallo("no_encontrada");
  const agenda = reserva.ocupaCupo ? await tx.get(`agenda/${reserva.fecha}`) : null;
  const bloqueoId = idBloqueoReserva(reserva);
  const bloqueo = await tx.get(`bloqueos/${bloqueoId}`);
  const resultado = prepararLiberacion({ reserva, agenda, estado, motivo: ctx.motivo, ahora: ctx.ahora });
  if (!resultado.ok || resultado.idempotente) return resultado;
  guardar(tx, `reservas/${reserva.id}`, resultado.reserva);
  if (resultado.tocaAgenda) guardar(tx, `agenda/${reserva.fecha}`, resultado.agenda);
  if (bloqueo) guardar(tx, `bloqueos/${bloqueoId}`, { ...bloqueo, liberado: true });
  return { ...resultado, bloqueoId };
}

export async function cancelarReserva(tx, ctx) {
  const reservaPrevia = await tx.get(`reservas/${ctx.reservaId}`);
  if (!reservaPrevia) return fallo("no_encontrada");
  const esDueno = ctx.rol === "cliente" && reservaPrevia.clienteUid === ctx.uid;
  if (!esDueno && !puede(ctx.rol, "reservas.gestionar")) return fallo("sin_permiso");
  if (esDueno && reservaPrevia.estado !== "pendiente_aprobacion" && reservaPrevia.estado !== "aprobada") {
    return fallo("estado_invalido");
  }
  const resultado = await liberarReserva(tx, ctx, "cancelada");
  if (!resultado.ok || resultado.idempotente) return resultado;
  const aviso = crearNotificacion({
    id: nid(),
    destinatarioUid: reservaPrevia.clienteUid,
    tipo: "reserva_cancelada",
    titulo: "Reserva cancelada",
    cuerpo: ctx.motivo,
    entidad: "reserva",
    entidadId: reservaPrevia.id,
    ahora: ctx.ahora,
  });
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "cancelar_reserva",
    entidad: "reserva",
    entidadId: reservaPrevia.id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: ctx.motivo,
    ahora: ctx.ahora,
  });
  guardar(tx, `notificaciones/${aviso.id}`, aviso);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return resultado;
}

export async function marcarNoAsistio(tx, ctx) {
  if (!puede(ctx.rol, "reservas.gestionar")) return fallo("sin_permiso");
  const resultado = await liberarReserva(tx, ctx, "no_asistio");
  if (!resultado.ok || resultado.idempotente) return resultado;
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "no_asistio",
    entidad: "reserva",
    entidadId: ctx.reservaId,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: ctx.motivo,
    ahora: ctx.ahora,
  });
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return resultado;
}

export async function reprogramarReserva(tx, ctx) {
  if (!puede(ctx.rol, "reservas.gestionar")) return fallo("sin_permiso");
  const reserva = await tx.get(`reservas/${ctx.reservaId}`);
  const config = await tx.get("config/negocio");
  if (!reserva) return fallo("no_encontrada");
  const agendaOrigen = await tx.get(`agenda/${reserva.fecha}`);
  const agendaDestino = ctx.fecha === reserva.fecha ? agendaOrigen : await tx.get(`agenda/${ctx.fecha}`);
  const bloqueoViejoId = idBloqueoReserva(reserva);
  const bloqueoNuevoId = idBloqueoReserva({ ...reserva, fecha: ctx.fecha, hora: ctx.hora });
  const bloqueoViejo = await tx.get(`bloqueos/${bloqueoViejoId}`);
  const bloqueoNuevo = bloqueoNuevoId === bloqueoViejoId ? bloqueoViejo : await tx.get(`bloqueos/${bloqueoNuevoId}`);
  if (bloqueoNuevo && bloqueoNuevo.reservaId !== reserva.id && bloqueoNuevo.liberado !== true) return fallo("duplicada");
  const resultado = prepararReprogramacion({
    reserva,
    agendaOrigen,
    agendaDestino,
    fecha: ctx.fecha,
    hora: ctx.hora,
    config,
    ahora: ctx.ahora,
  });
  if (!resultado.ok || resultado.idempotente) return resultado;
  resultado.reserva.horaClave = String(resultado.reserva.hora).replace(":", "");
  resultado.reserva.bloqueoId = idBloqueoReserva(resultado.reserva);
  const aviso = crearNotificacion({
    id: nid(),
    destinatarioUid: reserva.clienteUid,
    tipo: "reserva_reprogramada",
    titulo: "Reserva reprogramada",
    cuerpo: `Nuevo horario: ${ctx.fecha} ${ctx.hora}.`,
    entidad: "reserva",
    entidadId: reserva.id,
    ahora: ctx.ahora,
  });
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "reprogramar_reserva",
    entidad: "reserva",
    entidadId: reserva.id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: `${reserva.fecha} ${reserva.hora} → ${ctx.fecha} ${ctx.hora}`,
    ahora: ctx.ahora,
  });
  guardar(tx, `reservas/${reserva.id}`, resultado.reserva);
  if (resultado.tocaAgenda) {
    guardar(tx, `agenda/${resultado.agendaOrigen.fecha}`, resultado.agendaOrigen);
    if (!resultado.mismaFecha) guardar(tx, `agenda/${resultado.agendaDestino.fecha}`, resultado.agendaDestino);
  }
  if (bloqueoViejo) guardar(tx, `bloqueos/${bloqueoViejoId}`, { ...bloqueoViejo, liberado: true });
  guardar(tx, `bloqueos/${bloqueoNuevoId}`, {
    reservaId: reserva.id,
    clienteUid: reserva.clienteUid,
    vehiculoId: reserva.vehiculoId,
    fecha: ctx.fecha,
    hora: ctx.hora,
    liberado: false,
  });
  guardar(tx, `notificaciones/${aviso.id}`, aviso);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return resultado;
}

async function leerEspacios(tx, capacidad) {
  const espacios = [];
  for (let n = 1; n <= capacidad; n += 1) {
    const espacio = await tx.get(`espacios/${n}`);
    if (!espacio) return null;
    espacios.push({ ...espacio, numero: espacio.numero || n });
  }
  return espacios;
}

export async function recibirVehiculo(tx, ctx) {
  if (!puede(ctx.rol, "orden.recibir")) return fallo("sin_permiso");
  const reserva = await tx.get(`reservas/${ctx.reservaId}`);
  const config = await tx.get("config/negocio");
  const contador = await tx.get("contadores/ordenes");
  if (!reserva) return fallo("no_encontrada");
  if (reserva.ordenId) {
    const previa = await tx.get(`ordenes/${reserva.ordenId}`);
    return exito({ idempotente: true, orden: previa, reserva });
  }
  if (reserva.estado !== "aprobada" || reserva.porConfirmar) return fallo(reserva.porConfirmar ? "precio_sin_confirmar" : "estado_invalido");
  const vehiculo = await tx.get(`vehiculos/${reserva.vehiculoId}`);
  const espacios = await leerEspacios(tx, config.capacidadSimultanea);
  if (!espacios) return fallo("espacios_sin_configurar");
  const elegido = elegirEspacio(espacios, reserva.id);
  if (!elegido.ok) return elegido;
  const numero = (contador?.ultimo || 0) + 1;
  const preparada = prepararOrdenNueva({
    numero,
    reserva,
    vehiculo: { ...vehiculo, id: reserva.vehiculoId },
    cliente: { uid: reserva.clienteUid, nombre: reserva.clienteNombre, telefono: reserva.clienteTelefono },
    espacio: elegido.espacio,
    responsable: { uid: ctx.uid, nombre: ctx.nombre },
    ahora: ctx.ahora,
    origen: "reserva",
  });
  if (!preparada.ok) return preparada;
  const ordenId = ctx.ordenId || nid();
  const orden = { ...preparada.orden, id: ordenId };
  const espacio = { ...preparada.espacio, ordenId };
  const reservaSiguiente = { ...reserva, ordenId, espacioId: String(espacio.numero), actualizadaEn: ctx.ahora.toISOString() };
  const evento = crearEvento({
    id: nid(),
    entidad: "orden",
    entidadId: ordenId,
    clienteUid: orden.clienteUid,
    accion: "vehiculo_recibido",
    resumen: `Ingreso ${numeroOrden(numero)} en el espacio ${espacio.numero}.`,
    uid: ctx.uid,
    ahora: ctx.ahora,
  });
  const aviso = crearNotificacion({
    id: nid(),
    destinatarioUid: orden.clienteUid,
    tipo: "vehiculo_recibido",
    titulo: "Vehículo recibido",
    cuerpo: `Recibimos su vehículo. Orden ${numeroOrden(numero)}.`,
    entidad: "orden",
    entidadId: ordenId,
    ahora: ctx.ahora,
  });
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "recibir_vehiculo",
    entidad: "orden",
    entidadId: ordenId,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: numeroOrden(numero),
    ahora: ctx.ahora,
  });
  guardar(tx, `ordenes/${ordenId}`, orden);
  guardar(tx, `espacios/${espacio.numero}`, espacio);
  guardar(tx, `contadores/ordenes`, { ultimo: numero, establecimientoId: ESTABLECIMIENTO_ID });
  guardar(tx, `reservas/${reserva.id}`, reservaSiguiente);
  guardar(tx, `eventos/${evento.id}`, evento);
  guardar(tx, `notificaciones/${aviso.id}`, aviso);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return exito({ orden, reserva: reservaSiguiente, espacio });
}

export async function ingresarSinReserva(tx, ctx) {
  if (!puede(ctx.rol, "orden.recibir")) return fallo("sin_permiso");
  const config = await tx.get("config/negocio");
  const vehiculo = await tx.get(`vehiculos/${ctx.vehiculoId}`);
  const cliente = await tx.get(`usuarios/${ctx.clienteUid}`);
  const leido = await leerTarifaComoCatalogo(tx, ctx.servicioIds || []);
  const contador = await tx.get("contadores/ordenes");
  if (!vehiculo || !cliente) return fallo("no_encontrada");
  if (leido.error) return leido.error;
  const armado = construirLineas(leido.servicios, ctx.servicioIds, vehiculo.tipo);
  if (!armado.ok) return armado;
  if (armado.lineas.some((l) => l.porConfirmar)) return fallo("precio_sin_confirmar");
  const tot = totalesDeLineas(armado.lineas, 0);
  if (!tot.ok || tot.porConfirmar) return tot.ok ? fallo("precio_sin_confirmar") : tot;
  const horario = validarHorarioReserva({
    fecha: ctx.fecha,
    hora: ctx.hora,
    duracionMinutos: armado.duracionMinutos,
    config,
    ahora: ctx.ahora,
  });
  if (!horario.ok) return horario;
  const agendaExistente = await tx.get(`agenda/${ctx.fecha}`);
  const bloqueoId = idBloqueoReserva({
    clienteUid: ctx.clienteUid,
    vehiculoId: ctx.vehiculoId,
    fecha: ctx.fecha,
    hora: ctx.hora,
  });
  const bloqueoExistente = await tx.get(`bloqueos/${bloqueoId}`);
  if (bloqueoExistente && bloqueoExistente.liberado !== true) return fallo("duplicada");
  const espacios = await leerEspacios(tx, config.capacidadSimultanea);
  if (!espacios) return fallo("espacios_sin_configurar");
  const reservaId = ctx.reservaId || nid();
  const reservaBase = {
    id: reservaId,
    clienteUid: cliente.uid || ctx.clienteUid,
    clienteNombre: cliente.nombre,
    clienteTelefono: cliente.telefono || "",
    vehiculoId: ctx.vehiculoId,
    vehiculoResumen: resumenVehiculo(vehiculo),
    servicios: armado.lineas,
    fecha: ctx.fecha,
    hora: ctx.hora,
    duracionMinutos: armado.duracionMinutos,
    porConfirmar: false,
    subtotalCentavos: tot.subtotalCentavos,
    descuentoCentavos: 0,
    totalCentavos: tot.totalCentavos,
    estado: "pendiente_aprobacion",
    ocupaCupo: false,
    observaciones: texto(ctx.observaciones, 500),
    origen: "ingreso_directo",
    establecimientoId: ESTABLECIMIENTO_ID,
  };
  const aprobacion = prepararAprobacion({ reserva: reservaBase, agenda: agendaExistente, config, ahora: ctx.ahora });
  if (!aprobacion.ok) return aprobacion;
  const elegido = elegirEspacio(espacios, reservaId);
  if (!elegido.ok) return elegido;
  const numero = (contador?.ultimo || 0) + 1;
  const preparada = prepararOrdenNueva({
    numero,
    reserva: { ...aprobacion.reserva, observaciones: reservaBase.observaciones },
    vehiculo: { ...vehiculo, id: ctx.vehiculoId },
    cliente: { uid: ctx.clienteUid, nombre: cliente.nombre, telefono: cliente.telefono || "" },
    espacio: elegido.espacio,
    responsable: { uid: ctx.uid, nombre: ctx.nombre },
    ahora: ctx.ahora,
    origen: "ingreso_directo",
  });
  if (!preparada.ok) return preparada;
  const ordenId = ctx.ordenId || nid();
  const orden = { ...preparada.orden, id: ordenId };
  const espacio = { ...preparada.espacio, ordenId };
  const reserva = {
    ...aprobacion.reserva,
    ordenId,
    espacioId: String(espacio.numero),
    horaClave: String(aprobacion.reserva.hora).replace(":", ""),
    bloqueoId,
  };
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "ingreso_sin_reserva",
    entidad: "orden",
    entidadId: ordenId,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: numeroOrden(numero),
    ahora: ctx.ahora,
  });
  guardar(tx, `agenda/${ctx.fecha}`, aprobacion.agenda);
  guardar(tx, `bloqueos/${bloqueoId}`, {
    reservaId,
    clienteUid: ctx.clienteUid,
    vehiculoId: ctx.vehiculoId,
    fecha: ctx.fecha,
    hora: ctx.hora,
    liberado: false,
  });
  guardar(tx, `reservas/${reservaId}`, reserva);
  guardar(tx, `ordenes/${ordenId}`, orden);
  guardar(tx, `espacios/${espacio.numero}`, espacio);
  guardar(tx, `contadores/ordenes`, { ultimo: numero, establecimientoId: ESTABLECIMIENTO_ID });
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return exito({ orden, reserva, espacio });
}

export async function cambiarEstadoOrden(tx, ctx) {
  const orden = await tx.get(`ordenes/${ctx.ordenId}`);
  if (!orden) return fallo("no_encontrada");
  const reserva = orden.reservaId ? await tx.get(`reservas/${orden.reservaId}`) : null;
  const agenda = reserva?.ocupaCupo ? await tx.get(`agenda/${reserva.fecha}`) : null;
  const espacio = await tx.get(`espacios/${orden.espacioId}`);
  const usuario = await tx.get(`usuarios/${orden.clienteUid}`);
  const metricaDiaPrevia = await tx.get(`metricas_diarias/${fechaGuatemala(ctx.ahora)}`);
  const metricaMesPrevia = await tx.get(`metricas_mensuales/${mesGuatemala(ctx.ahora)}`);
  const bloqueoPrevio = reserva ? await tx.get(`bloqueos/${idBloqueoReserva(reserva)}`) : null;
  const metricasServicio = {};
  if (ctx.destino === "entregado") {
    for (const linea of orden.servicios || []) {
      metricasServicio[linea.servicioId] = await tx.get(`metricas_servicios/${linea.servicioId}`);
    }
  }
  const resultado = prepararTransicion({
    orden,
    destino: ctx.destino,
    rol: ctx.rol,
    motivo: ctx.motivo,
    ahora: ctx.ahora,
  });
  if (!resultado.ok || resultado.idempotente) return resultado;
  let reservaSiguiente = reserva;
  if (resultado.liberaCupo && reserva) {
    const libre = prepararLiberacion({
      reserva,
      agenda,
      estado: ctx.destino === "entregado" ? "atendida" : "cancelada",
      motivo: ctx.motivo || "Cierre de orden",
      ahora: ctx.ahora,
    });
    if (!libre.ok) return libre;
    reservaSiguiente = libre.reserva;
    guardar(tx, `reservas/${reserva.id}`, reservaSiguiente);
    if (libre.tocaAgenda) guardar(tx, `agenda/${reserva.fecha}`, libre.agenda);
    if (bloqueoPrevio) guardar(tx, `bloqueos/${idBloqueoReserva(reserva)}`, { ...bloqueoPrevio, liberado: true });
  }
  if (resultado.liberaEspacio && espacio) {
    guardar(tx, `espacios/${orden.espacioId}`, {
      ...espacio,
      estado: "pendiente_liberacion",
      actualizadoEn: ctx.ahora.toISOString(),
    });
  }
  const tipoAviso = {
    en_proceso: "servicio_iniciado",
    listo_para_entregar: "vehiculo_listo",
    entregado: "vehiculo_entregado",
    cancelada: "orden_cancelada",
  }[ctx.destino];
  if (tipoAviso) {
    const aviso = crearNotificacion({
      id: nid(),
      destinatarioUid: orden.clienteUid,
      tipo: tipoAviso,
      titulo: tipoAviso === "servicio_iniciado" ? "Servicio iniciado" : tipoAviso === "vehiculo_listo" ? "Vehículo listo para entregar" : tipoAviso === "vehiculo_entregado" ? "Vehículo entregado" : "Orden cancelada",
      cuerpo: `${numeroOrden(orden.numero)} · ${resultado.orden.vehiculoResumen}`,
      entidad: "orden",
      entidadId: orden.id,
      ahora: ctx.ahora,
    });
    guardar(tx, `notificaciones/${aviso.id}`, aviso);
  }
  if (ctx.destino === "entregado" && usuario) {
    guardar(tx, `usuarios/${orden.clienteUid}`, {
      ...usuario,
      serviciosEntregados: (usuario.serviciosEntregados || 0) + 1,
      ultimaOrdenEntregada: orden.id,
      ultimaEntregaEn: ctx.ahora.toISOString(),
    });
    const dia = sumarMetricaIngreso(metricaDiaPrevia, 0, fechaGuatemala(ctx.ahora));
    const mes = sumarMetricaIngreso(metricaMesPrevia, 0, mesGuatemala(ctx.ahora));
    guardar(tx, `metricas_diarias/${fechaGuatemala(ctx.ahora)}`, { ...dia, entregas: (metricaDiaPrevia?.entregas || 0) + 1, fecha: fechaGuatemala(ctx.ahora) });
    guardar(tx, `metricas_mensuales/${mesGuatemala(ctx.ahora)}`, { ...mes, entregas: (metricaMesPrevia?.entregas || 0) + 1, mes: mesGuatemala(ctx.ahora) });
    for (const linea of orden.servicios || []) {
      const metrica = metricasServicio[linea.servicioId];
      guardar(tx, `metricas_servicios/${linea.servicioId}`, {
        nombre: linea.nombre,
        cantidad: (metrica?.cantidad || 0) + 1,
        totalCentavos: (metrica?.totalCentavos || 0) + linea.precioCentavos,
      });
    }
  }
  if (ctx.destino === "cancelada") {
    const mes = metricaMesPrevia || { ingresosCentavos: 0, entregas: 0, cancelaciones: 0 };
    guardar(tx, `metricas_mensuales/${mesGuatemala(ctx.ahora)}`, {
      ...mes,
      cancelaciones: (mes.cancelaciones || 0) + 1,
      mes: mesGuatemala(ctx.ahora),
    });
  }
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "estado_orden",
    entidad: "orden",
    entidadId: orden.id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: `${orden.estado} → ${ctx.destino}`,
    ahora: ctx.ahora,
  });
  guardar(tx, `ordenes/${orden.id}`, resultado.orden);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return exito({ orden: resultado.orden, reserva: reservaSiguiente });
}

export async function autorizarEntregaSinPago(tx, ctx) {
  const orden = await tx.get(`ordenes/${ctx.ordenId}`);
  const resultado = prepararAutorizacionSinPago(orden, ctx.motivo, ctx.rol);
  if (!resultado.ok) return resultado;
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "entrega_sin_pago",
    entidad: "orden",
    entidadId: orden.id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: ctx.motivo,
    ahora: ctx.ahora,
  });
  guardar(tx, `ordenes/${orden.id}`, { ...resultado.orden, actualizadaEn: ctx.ahora.toISOString() });
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return resultado;
}

export async function guardarInspeccion(tx, ctx) {
  const orden = await tx.get(`ordenes/${ctx.ordenId}`);
  const preparada = prepararInspeccion(orden, { ...ctx.datos, registradaEn: ctx.ahora.toISOString() }, ctx.rol);
  if (!preparada.ok) return preparada;
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "inspeccion",
    entidad: "orden",
    entidadId: orden.id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: "Inspección inicial registrada.",
    ahora: ctx.ahora,
  });
  guardar(tx, `ordenes/${orden.id}`, { ...orden, inspeccion: preparada.inspeccion, actualizadaEn: ctx.ahora.toISOString() });
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return preparada;
}

export async function agregarAdicional(tx, ctx) {
  const orden = await tx.get(`ordenes/${ctx.ordenId}`);
  const resultado = prepararAdicional(orden, { ...ctx, uid: ctx.uid, id: ctx.adicionalId || nid() }, ctx.rol, ctx.ahora);
  if (!resultado.ok) return resultado;
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "adicional",
    entidad: "orden",
    entidadId: orden.id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: ctx.nombre,
    ahora: ctx.ahora,
  });
  guardar(tx, `ordenes/${orden.id}`, resultado.orden);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return resultado;
}

export async function aplicarDescuento(tx, ctx) {
  const orden = await tx.get(`ordenes/${ctx.ordenId}`);
  const resultado = prepararDescuento(orden, ctx.descuentoCentavos, ctx.motivo, ctx.rol, ctx.ahora);
  if (!resultado.ok) return resultado;
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "descuento",
    entidad: "orden",
    entidadId: orden.id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: ctx.motivo,
    ahora: ctx.ahora,
  });
  guardar(tx, `ordenes/${orden.id}`, resultado.orden);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return resultado;
}

export async function registrarPago(tx, ctx) {
  if (!puede(ctx.rol, "pagos.registrar")) return fallo("sin_permiso");
  const orden = await tx.get(`ordenes/${ctx.ordenId}`);
  const existente = await tx.get(`pagos/${ctx.idempotencyKey}`);
  const config = await tx.get("config/negocio");
  const caja = await tx.get("caja/actual");
  if (!orden) return fallo("no_encontrada");
  const resultado = prepararPago({
    orden: { ...orden, id: orden.id || ctx.ordenId },
    pagoExistente: existente ? { ...existente, id: ctx.idempotencyKey } : null,
    montoCentavos: ctx.montoCentavos,
    metodo: ctx.metodo,
    config,
    caja,
    responsable: { uid: ctx.uid, nombre: ctx.nombre },
    idempotencyKey: ctx.idempotencyKey,
    ahora: ctx.ahora,
    comprobante: ctx.comprobante || "",
  });
  if (!resultado.ok || resultado.idempotente) return resultado;
  const diaId = resultado.pago.fechaGuatemala;
  const mesId = resultado.pago.mesGuatemala;
  const metricaDia = await tx.get(`metricas_diarias/${diaId}`);
  const metricaMes = await tx.get(`metricas_mensuales/${mesId}`);
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "pago",
    entidad: "pago",
    entidadId: ctx.idempotencyKey,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: `${resultado.pago.metodo} ${resultado.pago.montoCentavos}`,
    ahora: ctx.ahora,
  });
  guardar(tx, `pagos/${ctx.idempotencyKey}`, { ...resultado.pago, id: ctx.idempotencyKey });
  guardar(tx, `ordenes/${orden.id}`, resultado.orden);
  if (resultado.caja !== caja) guardar(tx, "caja/actual", resultado.caja);
  if (resultado.movimiento) guardar(tx, `caja_movimientos/${nid()}`, resultado.movimiento);
  guardar(tx, `metricas_diarias/${diaId}`, { ...sumarMetricaIngreso(metricaDia, resultado.pago.montoCentavos, diaId), entregas: metricaDia?.entregas || 0, cancelaciones: metricaDia?.cancelaciones || 0, fecha: diaId });
  guardar(tx, `metricas_mensuales/${mesId}`, { ...sumarMetricaIngreso(metricaMes, resultado.pago.montoCentavos, mesId), entregas: metricaMes?.entregas || 0, cancelaciones: metricaMes?.cancelaciones || 0, mes: mesId });
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return resultado;
}

export async function anularPago(tx, ctx) {
  if (!puede(ctx.rol, "pagos.anular")) return fallo("sin_permiso");
  const pago = await tx.get(`pagos/${ctx.pagoId}`);
  if (!pago) return fallo("no_encontrada");
  const orden = await tx.get(`ordenes/${pago.ordenId}`);
  const caja = await tx.get("caja/actual");
  const resultado = prepararAnulacionPago({
    orden,
    pago: { ...pago, id: ctx.pagoId },
    caja,
    motivo: ctx.motivo,
    ahora: ctx.ahora,
    responsable: { uid: ctx.uid, nombre: ctx.nombre },
  });
  if (!resultado.ok) return resultado;
  const metricaDia = await tx.get(`metricas_diarias/${pago.fechaGuatemala}`);
  const metricaMes = await tx.get(`metricas_mensuales/${pago.mesGuatemala}`);
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "anular_pago",
    entidad: "pago",
    entidadId: ctx.pagoId,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: ctx.motivo,
    ahora: ctx.ahora,
  });
  guardar(tx, `pagos/${ctx.pagoId}`, resultado.pago);
  guardar(tx, `ordenes/${orden.id}`, resultado.orden);
  guardar(tx, "caja/actual", resultado.caja);
  if (resultado.movimiento) guardar(tx, `caja_movimientos/${nid()}`, resultado.movimiento);
  if (metricaDia) {
    guardar(tx, `metricas_diarias/${pago.fechaGuatemala}`, {
      ...metricaDia,
      ingresosCentavos: (metricaDia.ingresosCentavos || 0) - pago.montoCentavos,
    });
  }
  if (metricaMes) {
    guardar(tx, `metricas_mensuales/${pago.mesGuatemala}`, {
      ...metricaMes,
      ingresosCentavos: (metricaMes.ingresosCentavos || 0) - pago.montoCentavos,
    });
  }
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return resultado;
}

export async function abrirCaja(tx, ctx) {
  if (!puede(ctx.rol, "caja.gestionar")) return fallo("sin_permiso");
  const actual = await tx.get("caja/actual");
  const sesionId = ctx.sesionId || nid();
  const resultado = prepararAperturaCaja({
    cajaActual: actual,
    fondoInicialCentavos: ctx.fondoInicialCentavos,
    responsable: { uid: ctx.uid, nombre: ctx.nombre },
    ahora: ctx.ahora,
    sesionId,
  });
  if (!resultado.ok) return resultado;
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "abrir_caja",
    entidad: "caja",
    entidadId: sesionId,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: "Apertura de caja",
    ahora: ctx.ahora,
  });
  guardar(tx, "caja/actual", resultado.caja);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return resultado;
}

export async function movimientoCaja(tx, ctx) {
  if (!puede(ctx.rol, "caja.gestionar")) return fallo("sin_permiso");
  const caja = await tx.get("caja/actual");
  const id = ctx.movimientoId || nid();
  const resultado = prepararMovimientoCaja({
    caja,
    tipo: ctx.tipo,
    montoCentavos: ctx.montoCentavos,
    motivo: ctx.motivo,
    responsable: { uid: ctx.uid, nombre: ctx.nombre },
    ahora: ctx.ahora,
    id,
  });
  if (!resultado.ok) return resultado;
  guardar(tx, "caja/actual", resultado.caja);
  guardar(tx, `caja_movimientos/${id}`, resultado.movimiento);
  return resultado;
}

export async function cerrarCaja(tx, ctx) {
  if (!puede(ctx.rol, "caja.gestionar")) return fallo("sin_permiso");
  const caja = await tx.get("caja/actual");
  const resultado = prepararCierreCaja({
    caja,
    totalContadoCentavos: ctx.totalContadoCentavos,
    responsable: { uid: ctx.uid, nombre: ctx.nombre },
    ahora: ctx.ahora,
    observacion: ctx.observacion || "",
  });
  if (!resultado.ok) return resultado;
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "cerrar_caja",
    entidad: "caja",
    entidadId: caja.sesionId,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: `Diferencia ${resultado.caja.diferenciaCentavos}`,
    ahora: ctx.ahora,
  });
  guardar(tx, "caja/actual", resultado.caja);
  guardar(tx, `caja_historial/${caja.sesionId}`, resultado.caja);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return resultado;
}

export async function cambiarEspacio(tx, ctx) {
  const espacio = await tx.get(`espacios/${ctx.espacioId}`);
  const evaluacion = transicionEspacio(espacio, ctx.destino, ctx);
  if (!evaluacion.ok) return evaluacion;
  if (ctx.destino === "ocupado" && !puede(ctx.rol, "orden.recibir")) return fallo("sin_permiso");
  if (!evaluacion.forzar && !esPersonal(ctx.rol)) return fallo("sin_permiso");
  const siguiente = {
    ...espacio,
    estado: ctx.destino,
    reservaId: ctx.destino === "reservado" ? ctx.reservaId : ctx.destino === "disponible" ? null : espacio.reservaId,
    ordenId: ctx.destino === "disponible" ? null : espacio.ordenId,
    clienteNombre: ctx.destino === "disponible" ? "" : espacio.clienteNombre,
    vehiculoResumen: ctx.destino === "disponible" ? "" : espacio.vehiculoResumen,
    servicioResumen: ctx.destino === "disponible" ? "" : espacio.servicioResumen,
    ingresoEn: ctx.destino === "disponible" ? null : espacio.ingresoEn,
    actualizadoEn: ctx.ahora.toISOString(),
  };
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "estado_espacio",
    entidad: "espacio",
    entidadId: String(ctx.espacioId),
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: `${espacio.estado} → ${ctx.destino}${ctx.motivo ? `: ${ctx.motivo}` : ""}`,
    ahora: ctx.ahora,
  });
  guardar(tx, `espacios/${ctx.espacioId}`, siguiente);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return exito({ espacio: siguiente });
}

export async function registrarEvaluacion(tx, ctx) {
  const orden = await tx.get(`ordenes/${ctx.ordenId}`);
  const existente = await tx.get(`evaluaciones/${ctx.ordenId}`);
  const resultado = prepararEvaluacion({
    orden: orden ? { ...orden, id: ctx.ordenId } : null,
    evaluacionExistente: existente,
    datos: { ...ctx, creadaEn: ctx.ahora.toISOString() },
    clienteUid: ctx.uid,
  });
  if (!resultado.ok) return resultado;
  guardar(tx, `evaluaciones/${ctx.ordenId}`, resultado.evaluacion);
  return resultado;
}

export async function guardarVehiculo(tx, ctx) {
  const validado = validarVehiculo(ctx.datos);
  if (!validado.ok) return validado;
  const camposVehiculo = {
    marca: validado.marca,
    modelo: validado.modelo,
    color: validado.color,
    tipo: validado.tipo,
    anio: validado.anio,
    placa: validado.placa,
    placaNorm: validado.placaNorm,
  };
  const id = ctx.vehiculoId || nid();
  const previo = ctx.vehiculoId ? await tx.get(`vehiculos/${id}`) : null;
  if (previo && ctx.rol === "cliente" && previo.ownerUid !== ctx.uid) return fallo("sin_permiso");
  const ownerUid = previo?.ownerUid || ctx.uid;
  if (ctx.rol === "cliente" && ownerUid !== ctx.uid) return fallo("sin_permiso");
  if (previo && ctx.datos.ownerUid && ctx.datos.ownerUid !== previo.ownerUid && !puede(ctx.rol, "orden.recibir")) {
    return fallo("sin_permiso");
  }
  const placaAnterior = previo?.placaNorm || "";
  const placaVieja = placaAnterior ? await tx.get(`placas/${placaAnterior}`) : null;
  const placaNueva = camposVehiculo.placaNorm ? await tx.get(`placas/${camposVehiculo.placaNorm}`) : null;
  if (camposVehiculo.placaNorm && placaNueva && placaNueva.liberada !== true && placaNueva.vehiculoId !== id) {
    return fallo("placa_duplicada");
  }
  if (placaAnterior && placaAnterior !== camposVehiculo.placaNorm && placaVieja?.vehiculoId === id) {
    guardar(tx, `placas/${placaAnterior}`, { ...placaVieja, liberada: true });
  }
  if (camposVehiculo.placaNorm) {
    guardar(tx, `placas/${camposVehiculo.placaNorm}`, { vehiculoId: id, ownerUid: ctx.datos.ownerUid || ownerUid, liberada: false });
  }
  const vehiculo = {
    id,
    establecimientoId: ESTABLECIMIENTO_ID,
    ownerUid: ctx.datos.ownerUid || ownerUid,
    ...camposVehiculo,
    fotoPath: ctx.datos.fotoPath || previo?.fotoPath || "",
    activo: ctx.datos.activo !== false,
    actualizadoEn: ctx.ahora.toISOString(),
    creadoEn: previo?.creadoEn || ctx.ahora.toISOString(),
  };
  guardar(tx, `vehiculos/${id}`, vehiculo);
  return exito({ vehiculo });
}

export async function guardarServicio(tx, ctx) {
  if (!puede(ctx.rol, "servicios.editar")) return fallo("sin_permiso");
  const tarifas = (await tx.get("tarifas/vigentes")) || { servicios: {} };
  const id = ctx.servicio.id;
  if (!id || !texto(ctx.servicio.nombre, 80)) return fallo("datos_incompletos");
  if (!Number.isInteger(ctx.servicio.duracionMinutos) || ctx.servicio.duracionMinutos <= 0) return fallo("duracion_invalida");
  const servicio = {
    ...ctx.servicio,
    id,
    nombre: texto(ctx.servicio.nombre, 80),
    establecimientoId: ESTABLECIMIENTO_ID,
    actualizadoEn: ctx.ahora.toISOString(),
  };
  const tarifa = tarifaDesdeServicios(
    Object.entries({ ...tarifas.servicios, [id]: servicio }).map(([clave, valor]) => ({ id: clave, ...valor })),
    ctx.ahora.toISOString(),
  );
  guardar(tx, `servicios/${id}`, servicio);
  guardar(tx, "tarifas/vigentes", tarifa);
  return exito({ servicio });
}

export async function guardarConfiguracion(tx, ctx) {
  if (!puede(ctx.rol, "config.editar")) return fallo("sin_permiso");
  const actual = await tx.get("config/negocio");
  const contador = await tx.get("contadores/ordenes");
  const espacios = [];
  for (let n = 1; n <= Math.max(actual?.capacidadSimultanea || 0, ctx.config.capacidadSimultanea || 0); n += 1) {
    const espacio = await tx.get(`espacios/${n}`);
    if (espacio) espacios.push(espacio);
  }
  const validacion = validarConfigOperativa(ctx.config);
  if (!validacion.ok) return validacion;
  const resena = enlaceResena(ctx.config.googleMapsResena);
  if (!resena.ok) return resena;
  const ocupadas = espacios.filter((e) => e.estado !== "disponible").length;
  const capacidad = validarNuevaCapacidad({ capacidad: ctx.config.capacidadSimultanea, bahiasNoDisponibles: ocupadas });
  if (!capacidad.ok) return capacidad;
  const siguiente = {
    ...(actual || {}),
    ...ctx.config,
    whatsappApiActiva: false,
    pagosEnLineaActivos: false,
    googleMapsResena: resena.enlace,
    appCheckActivo: actual?.appCheckActivo === true,
    intervaloMinutos: 30,
    zonaHoraria: "America/Guatemala",
    moneda: "GTQ",
    idioma: "es",
    establecimientoId: ESTABLECIMIENTO_ID,
  };
  guardar(tx, "config/negocio", siguiente);
  if (!contador) guardar(tx, "contadores/ordenes", { ultimo: 0, establecimientoId: ESTABLECIMIENTO_ID });
  for (let n = 1; n <= siguiente.capacidadSimultanea; n += 1) {
    if (!espacios.find((e) => e.numero === n)) {
      guardar(tx, `espacios/${n}`, {
        numero: n,
        estado: "disponible",
        establecimientoId: ESTABLECIMIENTO_ID,
        reservaId: null,
        ordenId: null,
        clienteNombre: "",
        vehiculoResumen: "",
        servicioResumen: "",
        ingresoEn: null,
        responsableUid: null,
        responsableNombre: "",
      });
    }
  }
  return exito({ config: siguiente });
}

export async function registrarEvidencia(tx, ctx) {
  if (!puede(ctx.rol, "orden.operar") && !puede(ctx.rol, "orden.inspeccion")) return fallo("sin_permiso");
  const orden = await tx.get(`ordenes/${ctx.ordenId}`);
  if (!orden) return fallo("no_encontrada");
  if (["entregado", "cancelada"].includes(orden.estado)) return fallo("evidencia_bloqueada");
  const tipos = ["antes", "durante", "despues", "inspeccion"];
  if (!tipos.includes(ctx.tipo)) return fallo("datos_incompletos");
  if (!ctx.ruta) return fallo("datos_incompletos");
  const id = ctx.evidenciaId || nid();
  const evidencia = {
    id,
    ordenId: ctx.ordenId,
    clienteUid: orden.clienteUid,
    tipo: ctx.tipo,
    ruta: ctx.ruta,
    url: ctx.url || "",
    nota: texto(ctx.nota, 200),
    subidaPor: ctx.uid,
    creadaEn: ctx.ahora.toISOString(),
  };
  guardar(tx, `evidencias/${id}`, evidencia);
  return exito({ evidencia });
}

export async function crearCotizacion(tx, ctx) {
  const vehiculo = await tx.get(`vehiculos/${ctx.vehiculoId}`);
  const leido = await leerTarifaComoCatalogo(tx, ctx.servicioIds || []);
  if (!vehiculo || vehiculo.ownerUid !== ctx.cliente.uid) return fallo("sin_permiso");
  if (leido.error) return leido.error;
  const armado = construirLineas(leido.servicios, ctx.servicioIds, vehiculo.tipo);
  if (!armado.ok) return armado;
  const id = ctx.id || nid();
  const cotizacion = {
    id,
    establecimientoId: ESTABLECIMIENTO_ID,
    clienteUid: ctx.cliente.uid,
    clienteNombre: ctx.cliente.nombre,
    vehiculoId: ctx.vehiculoId,
    vehiculoResumen: resumenVehiculo(vehiculo),
    servicios: armado.lineas,
    observacion: texto(ctx.observacion, 500),
    estado: "pendiente",
    respuesta: "",
    creadaEn: ctx.ahora.toISOString(),
  };
  const aviso = crearNotificacion({
    id: nid(),
    destinatarioUid: "personal",
    tipo: "cotizacion",
    titulo: "Nueva cotización",
    cuerpo: `${ctx.cliente.nombre} pidió cotización.`,
    entidad: "cotizacion",
    entidadId: id,
    ahora: ctx.ahora,
  });
  guardar(tx, `cotizaciones/${id}`, cotizacion);
  guardar(tx, `notificaciones/${aviso.id}`, aviso);
  return exito({ cotizacion });
}

export async function responderCotizacion(tx, ctx) {
  if (!puede(ctx.rol, "reservas.gestionar")) return fallo("sin_permiso");
  const cotizacion = await tx.get(`cotizaciones/${ctx.cotizacionId}`);
  if (!cotizacion) return fallo("no_encontrada");
  if (!texto(ctx.respuesta, 800)) return fallo("motivo_requerido");
  const siguiente = { ...cotizacion, estado: "respondida", respuesta: texto(ctx.respuesta, 800), respondidaEn: ctx.ahora.toISOString() };
  const aviso = crearNotificacion({
    id: nid(),
    destinatarioUid: cotizacion.clienteUid,
    tipo: "cotizacion_respondida",
    titulo: "Respuesta a su cotización",
    cuerpo: siguiente.respuesta,
    entidad: "cotizacion",
    entidadId: cotizacion.id,
    ahora: ctx.ahora,
  });
  guardar(tx, `cotizaciones/${cotizacion.id}`, siguiente);
  guardar(tx, `notificaciones/${aviso.id}`, aviso);
  return exito({ cotizacion: siguiente });
}

export async function registrarGasto(tx, ctx) {
  if (!puede(ctx.rol, "gastos.ver")) return fallo("sin_permiso");
  const preparado = prepararGasto(ctx);
  if (!preparado.ok) return preparado;
  const id = ctx.id || nid();
  const gasto = {
    id,
    ...preparado.gasto,
    fecha: fechaGuatemala(ctx.ahora),
    registradoPor: ctx.uid,
    responsable: texto(ctx.responsable, 80),
    comprobante: texto(ctx.comprobante, 200),
    anulado: false,
    establecimientoId: ESTABLECIMIENTO_ID,
    creadoEn: ctx.ahora.toISOString(),
  };
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "gasto",
    entidad: "gasto",
    entidadId: id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: `${gasto.categoria}: ${gasto.descripcion}`,
    ahora: ctx.ahora,
  });
  guardar(tx, `gastos/${id}`, gasto);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return exito({ gasto });
}

export async function guardarProducto(tx, ctx) {
  if (!puede(ctx.rol, "inventario.editar")) return fallo("sin_permiso");
  const nombre = texto(ctx.nombre, 80);
  if (!nombre) return fallo("datos_incompletos");
  const id = ctx.id || nid();
  const actual = await tx.get(`inventario/${id}`);
  const preparado = prepararMovimientoInventario({
    tipo: ctx.tipo || (actual ? "ajuste" : "entrada"),
    cantidad: ctx.cantidad,
    existencia: actual?.existencia || 0,
    minimo: Number.isInteger(ctx.minimo) ? ctx.minimo : (actual?.minimo || 0),
  });
  if (!preparado.ok) return preparado;
  const producto = {
    id,
    nombre,
    existencia: preparado.existencia,
    minimo: Number.isInteger(ctx.minimo) ? ctx.minimo : (actual?.minimo || 0),
    unidad: texto(ctx.unidad, 20) || "unidad",
    bajo: preparado.bajo,
    establecimientoId: ESTABLECIMIENTO_ID,
    actualizadoEn: ctx.ahora.toISOString(),
  };
  guardar(tx, `inventario/${id}`, producto);
  return exito({ producto });
}

export async function registrarCanje(tx, ctx) {
  if (!puede(ctx.rol, "fidelizacion.canjear")) return fallo("sin_permiso");
  const cliente = await tx.get(`usuarios/${ctx.clienteUid}`);
  if (!cliente || cliente.role !== "cliente") return fallo("no_encontrada");
  const config = await tx.get("config/negocio");
  const umbral = config?.visitasParaFrecuente || 5;
  const id = `${ctx.clienteUid}_${umbral}`;
  const previo = await tx.get(`canjes/${id}`);
  const preparado = prepararCanje({ visitas: cliente.serviciosEntregados || 0, umbral, yaCanjeado: Boolean(previo) });
  if (!preparado.ok) return preparado;
  const canje = {
    id,
    clienteUid: ctx.clienteUid,
    clienteNombre: cliente.nombre || "",
    visitas: cliente.serviciosEntregados || 0,
    umbral,
    beneficio: texto(ctx.beneficio, 120) || "Beneficio de cliente frecuente",
    entregadoPor: ctx.uid,
    creadoEn: ctx.ahora.toISOString(),
    establecimientoId: ESTABLECIMIENTO_ID,
  };
  const auditoria = crearAuditoria({
    id: nid(),
    accion: "canje",
    entidad: "canje",
    entidadId: id,
    uid: ctx.uid,
    rol: ctx.rol,
    resumen: `${canje.clienteNombre}: ${canje.beneficio}`,
    ahora: ctx.ahora,
  });
  guardar(tx, `canjes/${id}`, canje);
  guardar(tx, `auditoria/${auditoria.id}`, auditoria);
  return exito({ canje });
}

export function ejecutar(adaptador, operacion) {
  return adaptador.transaction(async (tx) => {
    const resultado = await operacion(tx);
    resultado._escribir = resultado.ok === true && resultado.idempotente !== true;
    return resultado;
  });
}

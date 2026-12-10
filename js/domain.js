/**
 * Núcleo de negocio de TETTO'S CAR WASH 2.0.
 * Funciones puras: no tocan Firebase ni el DOM.
 * El dinero se maneja en centavos de quetzal (enteros).
 */

export const VERSION_SISTEMA = "2.0.0";
export const ZONA_HORARIA = "America/Guatemala";
export const MONEDA = "GTQ";
export const ESTABLECIMIENTO_ID = "tettos-poptun";

export const ROLES = Object.freeze([
  "administrador",
  "recepcion",
  "operador",
  "caja",
  "cliente",
]);

export const TIPOS_VEHICULO = Object.freeze([
  { id: "sedan", nombre: "Sedán" },
  { id: "hatchback", nombre: "Hatchback" },
  { id: "suv", nombre: "SUV" },
  { id: "pickup", nombre: "Pickup" },
  { id: "camioneta", nombre: "Camioneta" },
  { id: "motocicleta", nombre: "Motocicleta" },
  { id: "otro", nombre: "Otro" },
]);

export const ESTADOS_RESERVA = Object.freeze([
  "pendiente_aprobacion",
  "aprobada",
  "rechazada",
  "cancelada",
  "no_asistio",
  "atendida",
]);

export const ESTADOS_ORDEN = Object.freeze([
  "recibida",
  "en_inspeccion",
  "en_proceso",
  "en_revision_final",
  "listo_para_entregar",
  "entregado",
  "cancelada",
]);

export const ESTADOS_ESPACIO = Object.freeze([
  "disponible",
  "reservado",
  "ocupado",
  "en_limpieza",
  "pendiente_liberacion",
]);

export const ETIQUETAS_ESTADO = Object.freeze({
  pendiente_aprobacion: "Pendiente de aprobación",
  solicitud_recibida: "Solicitud recibida",
  reserva_aprobada: "Reserva aprobada",
  aprobada: "Reserva aprobada",
  rechazada: "Rechazada",
  cancelada: "Cancelado",
  no_asistio: "No se presentó",
  atendida: "Entregado",
  recibida: "Vehículo recibido",
  en_inspeccion: "En inspección",
  en_proceso: "En proceso",
  en_revision_final: "En revisión final",
  listo_para_entregar: "Listo para entregar",
  entregado: "Entregado",
  disponible: "Disponible",
  reservado: "Reservado",
  ocupado: "Ocupado",
  en_limpieza: "En limpieza",
  pendiente_liberacion: "Pendiente de liberación",
  pendiente: "Pago pendiente",
  parcial: "Pago parcial",
  pagado: "Pagado",
  sin_cargo: "Sin cargo",
});

const TRANSICIONES_OPERACION = Object.freeze({
  recibida: ["en_inspeccion", "cancelada"],
  en_inspeccion: ["en_proceso", "cancelada"],
  en_proceso: ["en_revision_final", "cancelada"],
  en_revision_final: ["listo_para_entregar", "en_proceso"],
  listo_para_entregar: ["entregado", "en_revision_final"],
  entregado: [],
  cancelada: [],
});

const TRANSICIONES_OPERADOR = Object.freeze({
  recibida: [],
  en_inspeccion: [],
  en_proceso: ["en_revision_final"],
  en_revision_final: ["listo_para_entregar", "en_proceso"],
  listo_para_entregar: [],
  entregado: [],
  cancelada: [],
});

const SIN_TRANSICION = Object.freeze({
  recibida: [],
  en_inspeccion: [],
  en_proceso: [],
  en_revision_final: [],
  listo_para_entregar: [],
  entregado: [],
  cancelada: [],
});

export const TRANSICIONES_POR_ROL = Object.freeze({
  administrador: TRANSICIONES_OPERACION,
  recepcion: TRANSICIONES_OPERACION,
  operador: TRANSICIONES_OPERADOR,
  caja: SIN_TRANSICION,
  cliente: SIN_TRANSICION,
});

const ACCIONES = Object.freeze({
  "config.editar": ["administrador"],
  "servicios.editar": ["administrador"],
  "promociones.editar": ["administrador"],
  "personal.editar": ["administrador"],
  "auditoria.ver": ["administrador"],
  "reservas.gestionar": ["administrador", "recepcion"],
  "orden.recibir": ["administrador", "recepcion"],
  "orden.inspeccion": ["administrador", "recepcion"],
  "orden.operar": ["administrador", "recepcion", "operador"],
  "orden.entregar": ["administrador", "recepcion"],
  "orden.cancelar": ["administrador", "recepcion"],
  "pagos.registrar": ["administrador", "caja"],
  "pagos.anular": ["administrador"],
  "caja.gestionar": ["administrador", "caja"],
  "descuentos.aplicar": ["administrador", "caja"],
  "entrega.sin_pago": ["administrador"],
  "espacios.forzar": ["administrador"],
  "clientes.ver": ["administrador", "recepcion", "caja"],
  "ingresos.ver": ["administrador", "caja"],
  "gastos.ver": ["administrador", "caja"],
  "inventario.editar": ["administrador"],
  "fidelizacion.canjear": ["administrador", "recepcion"],
  "reportes.ver": ["administrador", "caja"],
});

export const MENSAJES = Object.freeze({
  sin_permiso: "No tiene permiso para esta operación.",
  no_encontrada: "No se encontró el registro.",
  estado_invalido: "La operación no corresponde al estado actual.",
  sin_capacidad: "No hay capacidad en ese horario. El límite simultáneo está ocupado.",
  fuera_de_horario: "Ese horario queda fuera del horario de atención.",
  fecha_pasada: "No se pueden hacer reservas en una fecha anterior.",
  hora_pasada: "Esa hora ya pasó. Elija otro horario.",
  fecha_invalida: "La fecha no es válida.",
  fecha_cerrada: "El establecimiento no atiende en esa fecha.",
  dia_cerrado: "El establecimiento no atiende ese día.",
  hora_invalida: "La hora no es válida.",
  hora_no_alineada: "Elija un horario en intervalos de 30 minutos.",
  duracion_invalida: "La duración del servicio no es válida.",
  fuera_de_rango_reglas: "Ese horario está fuera del rango que las reglas del servidor permiten configurar.",
  precio_sin_confirmar: "Hay servicios sin precio confirmado. El comerciante debe indicar el precio antes de aprobar.",
  precio_invalido: "El precio indicado no es válido.",
  precio_bajo_minimo: "El precio no puede ser menor al publicado.",
  descuento_invalido: "El descuento no es válido.",
  descuento_bajo_pagado: "El descuento dejaría el total por debajo de lo ya cobrado.",
  servicio_inactivo: "Ese servicio no está disponible.",
  tipo_no_aplica: "Ese servicio no aplica al tipo de vehículo.",
  servicios_vacios: "Seleccione al menos un servicio.",
  cupo_inconsistente: "La disponibilidad quedó inconsistente. Recargue y revise antes de continuar.",
  duplicada: "Ya existe una solicitud activa para ese vehículo, fecha y hora.",
  monto_invalido: "El monto debe ser mayor que cero.",
  existencia_insuficiente: "No hay existencia suficiente para esa salida.",
  visitas_insuficientes: "Aún no alcanza las visitas requeridas.",
  canje_duplicado: "Ese beneficio ya fue entregado.",
  enlace_resena_invalido: "El enlace de reseña debe ser una dirección https de Google Maps.",
  excede_saldo: "El monto es mayor que el saldo pendiente.",
  orden_cancelada: "No se puede cobrar una orden cancelada.",
  caja_cerrada: "Abra la caja antes de registrar el movimiento.",
  caja_abierta: "Ya hay una caja abierta. Ciérrela antes de abrir otra.",
  metodo_invalido: "Ese método de pago no está habilitado.",
  idempotencia_distinta: "Esta operación ya se registró con otros datos. No se volvió a cobrar.",
  ya_anulado: "Ese pago ya estaba anulado.",
  saldo_pendiente: "No se puede entregar el vehículo mientras exista saldo pendiente.",
  sin_espacio: "Los espacios físicos están ocupados. Libere uno antes de recibir otro vehículo.",
  espacio_incorrecto: "Ese espacio no está disponible para este vehículo.",
  motivo_requerido: "Indique el motivo.",
  evaluacion_duplicada: "Este servicio ya fue evaluado.",
  orden_no_entregada: "Solo se puede evaluar un servicio ya entregado.",
  placa_duplicada: "Esa placa ya está registrada en otro vehículo.",
  datos_incompletos: "Faltan datos obligatorios.",
  capacidad_invalida: "La capacidad debe ser un número entero entre 1 y 8.",
  capacidad_menor_que_ocupacion: "No puede reducir la capacidad por debajo de los espacios ocupados ahora.",
  horario_config_invalido: "El horario debe estar entre 06:00 y 20:00, con apertura anterior al cierre.",
  intervalo_fijo: "El intervalo de reservas es de 30 minutos.",
  foto_grande: "La fotografía supera el tamaño permitido (4.5 MB).",
  foto_tipo: "Solo se aceptan imágenes.",
  promocion_inactiva: "La promoción o el cupón no está vigente.",
  cupon_agotado: "Ese cupón ya alcanzó su límite de usos.",
  promocion_no_aplicable: "Esa promoción no se puede aplicar a esta solicitud.",
  conflicto: "Otro usuario modificó este registro al mismo tiempo. Se reintentará.",
  inspeccion_bloqueada: "La inspección ya no se puede modificar en este estado.",
  adicional_invalido: "El servicio adicional necesita nombre y precio.",
  pago_sesion_ajena: "El pago pertenece a otra orden.",
  espacios_sin_configurar: "Los espacios del establecimiento no están configurados.",
  ya_recibida: "Este vehículo ya tiene una orden de trabajo.",
  usuario_inactivo: "Esta cuenta está desactivada.",
  rol_invalido: "El rol indicado no existe.",
  no_ultimo_admin: "Debe quedar al menos un administrador activo.",
  caja_monto_invalido: "El monto del movimiento no es válido.",
  caja_efectivo_insuficiente: "El egreso supera el efectivo esperado en caja.",
  total_contado_invalido: "El total contado no es válido.",
  evidencia_bloqueada: "Ya no se pueden agregar fotografías a esta orden.",
  cortesia_sin_motivo: "Un precio de cero requiere un motivo.",
});

export const CONFIG_INICIAL = Object.freeze({
  establecimientoId: ESTABLECIMIENTO_ID,
  nombre: "TETTO'S CAR WASH 2.0",
  direccion: "Barrio el centro, Poptún, Petén",
  telefono: "47971559",
  whatsapp: "50247971559",
  zonaHoraria: ZONA_HORARIA,
  moneda: MONEDA,
  idioma: "es",
  capacidadSimultanea: 4,
  horaApertura: "08:00",
  horaCierre: "18:00",
  intervaloMinutos: 30,
  diasAbiertos: [0, 1, 2, 3, 4, 5, 6],
  fechasCerradas: [],
  reservasRequierenAprobacion: true,
  pagosSoloPresenciales: true,
  metodosPago: [
    { id: "efectivo", nombre: "Efectivo", activo: true, afectaCaja: true },
    { id: "transferencia", nombre: "Transferencia", activo: true, afectaCaja: false },
    { id: "otro", nombre: "Otro", activo: true, afectaCaja: false },
  ],
  visitasParaFrecuente: 5,
  diasRecordatorio: 30,
  whatsappApiActiva: false,
  pagosEnLineaActivos: false,
  appCheckActivo: false,
  googleMapsResena: "",
  versionSistema: VERSION_SISTEMA,
});

export const CLAVES_CUPO = generarClaves("06:00", "20:00", 30);

export function fallo(codigo, extra = {}) {
  return { ok: false, codigo, mensaje: MENSAJES[codigo] || codigo, ...extra };
}

export function exito(data = {}) {
  return { ok: true, ...data };
}

export function puede(rol, accion) {
  const lista = ACCIONES[accion];
  return Array.isArray(lista) && lista.includes(rol);
}

export function esPersonal(rol) {
  return rol === "administrador" || rol === "recepcion" || rol === "operador" || rol === "caja";
}

export function etiquetaEstado(estado) {
  return ETIQUETAS_ESTADO[estado] || estado || "—";
}

export function generarClaves(apertura, cierre, intervalo) {
  const claves = [];
  const inicio = minutos(apertura);
  const fin = minutos(cierre);
  for (let t = inicio; t < fin; t += intervalo) claves.push(claveDesdeMinutos(t));
  return claves;
}

export function minutos(hora) {
  const [h, m] = String(hora).split(":").map(Number);
  return h * 60 + m;
}

export function horaDesdeMinutos(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function claveDesdeMinutos(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}${String(m).padStart(2, "0")}`;
}

export function horaDesdeClave(clave) {
  return `${clave.slice(0, 2)}:${clave.slice(2)}`;
}

export function esHoraValida(hora) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(hora);
}

export function esFechaValida(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || "")) return false;
  const [y, m, d] = fecha.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function fechaGuatemala(ahora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_HORARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ahora);
}

export function minutosAhoraGuatemala(ahora = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA_HORARIA,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(ahora);
  let h = Number(parts.find((p) => p.type === "hour").value);
  const m = Number(parts.find((p) => p.type === "minute").value);
  if (h === 24) h = 0;
  return h * 60 + m;
}

export function fechaHoraLegible(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: ZONA_HORARIA,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export function diaSemana(fecha) {
  const instante = new Date(`${fecha}T12:00:00-06:00`);
  return instante.getUTCDay();
}

export function mesGuatemala(ahora = new Date()) {
  return fechaGuatemala(ahora).slice(0, 7);
}

export function minutosOcupados(duracionMinutos, intervalo = 30) {
  if (!Number.isInteger(duracionMinutos) || duracionMinutos <= 0) return 0;
  return Math.ceil(duracionMinutos / intervalo) * intervalo;
}

export function clavesEntre(inicioMin, finMin) {
  const claves = [];
  for (let t = inicioMin; t < finMin; t += 30) claves.push(claveDesdeMinutos(t));
  return claves;
}

export function agendaVacia(fecha, ahoraIso = null) {
  const slots = {};
  for (const clave of CLAVES_CUPO) slots[clave] = 0;
  return {
    fecha,
    establecimientoId: ESTABLECIMIENTO_ID,
    lockReservaId: null,
    slots,
    actualizadoEn: ahoraIso,
  };
}

export function maximoCupo(agenda) {
  if (!agenda?.slots) return 0;
  return Math.max(0, ...Object.values(agenda.slots));
}

export function validarConfigOperativa(config) {
  if (!config) return fallo("datos_incompletos");
  if (config.intervaloMinutos !== 30) return fallo("intervalo_fijo");
  if (!esHoraValida(config.horaApertura) || !esHoraValida(config.horaCierre)) return fallo("horario_config_invalido");
  const apertura = minutos(config.horaApertura);
  const cierre = minutos(config.horaCierre);
  if (apertura < minutos("06:00") || cierre > minutos("20:00") || apertura >= cierre) {
    return fallo("horario_config_invalido");
  }
  if (!Number.isInteger(config.capacidadSimultanea) || config.capacidadSimultanea < 1 || config.capacidadSimultanea > 8) {
    return fallo("capacidad_invalida");
  }
  if (!Array.isArray(config.diasAbiertos) || config.diasAbiertos.some((d) => d < 0 || d > 6)) {
    return fallo("horario_config_invalido");
  }
  return exito();
}

export function validarHorarioReserva({ fecha, hora, duracionMinutos, config, ahora = new Date() }) {
  const base = validarConfigOperativa(config);
  if (!base.ok) return base;
  if (!esFechaValida(fecha)) return fallo("fecha_invalida");
  const hoy = fechaGuatemala(ahora);
  if (fecha < hoy) return fallo("fecha_pasada");
  if ((config.fechasCerradas || []).includes(fecha)) return fallo("fecha_cerrada");
  if (!(config.diasAbiertos || []).includes(diaSemana(fecha))) return fallo("dia_cerrado");
  if (!esHoraValida(hora)) return fallo("hora_invalida");
  const inicio = minutos(hora);
  if (inicio % 30 !== 0) return fallo("hora_no_alineada");
  const apertura = minutos(config.horaApertura);
  const cierre = minutos(config.horaCierre);
  if (inicio < apertura) return fallo("fuera_de_horario");
  const ocupados = minutosOcupados(duracionMinutos, 30);
  if (ocupados <= 0) return fallo("duracion_invalida");
  if (inicio + ocupados > cierre) return fallo("fuera_de_horario");
  if (fecha === hoy && inicio < minutosAhoraGuatemala(ahora)) return fallo("hora_pasada");
  const slots = clavesEntre(inicio, inicio + ocupados);
  if (slots.some((s) => !CLAVES_CUPO.includes(s))) return fallo("fuera_de_rango_reglas");
  return exito({ slots, ocupadosMinutos: ocupados, inicioMinutos: inicio, finMinutos: inicio + ocupados });
}

export function disponibilidadDelDia({ agenda, config, duracionMinutos, fecha, ahora = new Date() }) {
  const base = agenda && agenda.fecha === fecha ? agenda : agendaVacia(fecha);
  const apertura = minutos(config.horaApertura);
  const cierre = minutos(config.horaCierre);
  const opciones = [];
  for (let t = apertura; t < cierre; t += 30) {
    const hora = horaDesdeMinutos(t);
    const evaluacion = validarHorarioReserva({ fecha, hora, duracionMinutos, config, ahora });
    if (!evaluacion.ok && evaluacion.codigo !== "sin_capacidad") {
      if (evaluacion.codigo === "hora_pasada" || evaluacion.codigo === "fuera_de_horario") {
        opciones.push({ hora, disponible: false, motivo: evaluacion.codigo, ocupados: 0 });
      }
      continue;
    }
    const slots = evaluacion.ok ? evaluacion.slots : [];
    let ocupados = 0;
    let disponible = true;
    for (const s of slots) {
      ocupados = Math.max(ocupados, base.slots[s] || 0);
      if ((base.slots[s] || 0) >= config.capacidadSimultanea) disponible = false;
    }
    opciones.push({
      hora,
      disponible,
      motivo: disponible ? null : "sin_capacidad",
      ocupados,
      capacidad: config.capacidadSimultanea,
      libres: Math.max(0, config.capacidadSimultanea - ocupados),
    });
  }
  return opciones;
}

export function precioDeServicio(servicio, tipoVehiculo) {
  if (!servicio || servicio.activo === false) return fallo("servicio_inactivo");
  if (Array.isArray(servicio.tiposVehiculo) && servicio.tiposVehiculo.length && !servicio.tiposVehiculo.includes(tipoVehiculo)) {
    return fallo("tipo_no_aplica");
  }
  let precio = servicio.precioCentavos ?? null;
  if (servicio.preciosPorTipo && Object.prototype.hasOwnProperty.call(servicio.preciosPorTipo, tipoVehiculo)) {
    precio = servicio.preciosPorTipo[tipoVehiculo];
  }
  if (precio === null || precio === undefined || precio < 0) {
    return exito({ precioCentavos: null, porConfirmar: true, precioDesde: false });
  }
  if (!Number.isInteger(precio) || precio < 0) return fallo("precio_invalido");
  return exito({
    precioCentavos: precio,
    porConfirmar: servicio.precioDesde === true,
    precioDesde: servicio.precioDesde === true,
  });
}

export function construirLineas(serviciosCatalogo, ids, tipoVehiculo) {
  if (!Array.isArray(ids) || ids.length === 0) return fallo("servicios_vacios");
  if (new Set(ids).size !== ids.length) return fallo("datos_incompletos");
  if (ids.length > 8) return fallo("datos_incompletos");
  const lineas = [];
  let duracion = 0;
  for (const id of ids) {
    const servicio = serviciosCatalogo.find((s) => s.id === id);
    const precio = precioDeServicio(servicio, tipoVehiculo);
    if (!precio.ok) return precio;
    duracion += servicio.duracionMinutos;
    lineas.push({
      servicioId: servicio.id,
      nombre: servicio.nombre,
      categoria: servicio.categoria,
      duracionMinutos: servicio.duracionMinutos,
      precioCatalogoCentavos: precio.precioCentavos,
      precioCentavos: precio.porConfirmar ? null : precio.precioCentavos,
      porConfirmar: precio.porConfirmar,
      precioDesde: precio.precioDesde,
    });
  }
  return exito({ lineas, duracionMinutos: duracion });
}

export function totalesDeLineas(lineas, descuentoCentavos = 0) {
  if (lineas.some((l) => l.porConfirmar || l.precioCentavos === null)) {
    return exito({ porConfirmar: true, subtotalCentavos: null, descuentoCentavos: 0, totalCentavos: null });
  }
  const subtotal = lineas.reduce((s, l) => s + l.precioCentavos, 0);
  if (!Number.isInteger(descuentoCentavos) || descuentoCentavos < 0 || descuentoCentavos > subtotal) {
    return fallo("descuento_invalido");
  }
  return exito({
    porConfirmar: false,
    subtotalCentavos: subtotal,
    descuentoCentavos,
    totalCentavos: subtotal - descuentoCentavos,
  });
}

export function calcularCupon(promo, subtotalCentavos, ahora = new Date(), usosActuales = 0) {
  if (!promo || promo.activo !== true) return fallo("promocion_inactiva");
  const hoy = fechaGuatemala(ahora);
  if (promo.inicio && hoy < promo.inicio) return fallo("promocion_inactiva");
  if (promo.fin && hoy > promo.fin) return fallo("promocion_inactiva");
  if (promo.usosMax != null && usosActuales >= promo.usosMax) return fallo("cupon_agotado");
  if (subtotalCentavos == null) return fallo("promocion_no_aplicable");
  let descuento = 0;
  if (promo.tipo === "porcentaje") {
    if (!Number.isInteger(promo.valor) || promo.valor <= 0 || promo.valor > 100) return fallo("promocion_no_aplicable");
    descuento = Math.floor((subtotalCentavos * promo.valor) / 100);
  } else if (promo.tipo === "monto") {
    if (!Number.isInteger(promo.valor) || promo.valor <= 0) return fallo("promocion_no_aplicable");
    descuento = promo.valor;
  } else {
    return fallo("promocion_no_aplicable");
  }
  return exito({ descuentoCentavos: Math.min(descuento, subtotalCentavos) });
}

export function idBloqueoReserva({ clienteUid, vehiculoId, fecha, hora }) {
  return `${clienteUid}_${vehiculoId}_${fecha}_${hora.replace(":", "")}`;
}

export function normalizarPlaca(placa) {
  if (placa == null) return "";
  return String(placa).toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function validarVehiculo(datos) {
  const marca = texto(datos.marca, 40);
  const modelo = texto(datos.modelo, 40);
  const color = texto(datos.color, 30);
  if (!marca || !modelo || !color) return fallo("datos_incompletos");
  if (!TIPOS_VEHICULO.some((t) => t.id === datos.tipo)) return fallo("datos_incompletos");
  const anio = Number(datos.anio);
  const anioMax = new Date().getFullYear() + 1;
  if (!Number.isInteger(anio) || anio < 1970 || anio > anioMax) return fallo("datos_incompletos");
  const placaNorm = normalizarPlaca(datos.placa);
  if (placaNorm && (placaNorm.length < 3 || placaNorm.length > 10)) return fallo("datos_incompletos");
  return exito({
    marca,
    modelo,
    color,
    tipo: datos.tipo,
    anio,
    placa: placaNorm ? texto(datos.placa, 12).toUpperCase() : "",
    placaNorm,
  });
}

export function confirmarPreciosReserva(reserva, precios, motivoCortesia = "") {
  if (!reserva || reserva.estado !== "pendiente_aprobacion") return fallo("estado_invalido");
  const lineas = [];
  for (const linea of reserva.servicios) {
    if (!linea.porConfirmar) {
      lineas.push(linea);
      continue;
    }
    const precio = precios?.[linea.servicioId];
    if (!Number.isInteger(precio) || precio < 0) return fallo("precio_invalido");
    if (linea.precioCatalogoCentavos != null && precio < linea.precioCatalogoCentavos) {
      return fallo("precio_bajo_minimo");
    }
    if (precio === 0 && !texto(motivoCortesia, 200)) return fallo("cortesia_sin_motivo");
    lineas.push({
      ...linea,
      precioCentavos: precio,
      porConfirmar: false,
    });
  }
  const tot = totalesDeLineas(lineas, 0);
  if (!tot.ok) return tot;
  return exito({
    servicios: lineas,
    porConfirmar: false,
    subtotalCentavos: tot.subtotalCentavos,
    descuentoCentavos: 0,
    totalCentavos: tot.totalCentavos,
    motivoCortesia: texto(motivoCortesia, 200),
  });
}

export function prepararAprobacion({ reserva, agenda, config, ahora = new Date() }) {
  if (!reserva) return fallo("no_encontrada");
  if (reserva.estado === "aprobada" && reserva.ocupaCupo === true) {
    return exito({ idempotente: true, reserva, agenda });
  }
  if (reserva.estado !== "pendiente_aprobacion") return fallo("estado_invalido");
  if (reserva.porConfirmar) return fallo("precio_sin_confirmar");
  const horario = validarHorarioReserva({
    fecha: reserva.fecha,
    hora: reserva.hora,
    duracionMinutos: reserva.duracionMinutos,
    config,
    ahora,
  });
  if (!horario.ok) return horario;
  const base = agenda?.fecha === reserva.fecha ? clonar(agenda) : agendaVacia(reserva.fecha);
  for (const slot of horario.slots) {
    const ocupados = base.slots[slot] || 0;
    if (ocupados >= config.capacidadSimultanea) {
      return fallo("sin_capacidad", { hora: horaDesdeClave(slot), ocupados, capacidad: config.capacidadSimultanea });
    }
  }
  for (const slot of horario.slots) base.slots[slot] += 1;
  base.lockReservaId = reserva.id;
  base.actualizadoEn = ahora.toISOString();
  const siguiente = {
    ...reserva,
    estado: "aprobada",
    ocupaCupo: true,
    slots: horario.slots,
    aprobadaEn: ahora.toISOString(),
    actualizadaEn: ahora.toISOString(),
  };
  return exito({ reserva: siguiente, agenda: base, creoAgenda: !agenda });
}

export function prepararRechazo({ reserva, motivo, ahora = new Date() }) {
  if (!reserva) return fallo("no_encontrada");
  if (reserva.estado === "rechazada") return exito({ idempotente: true, reserva });
  if (reserva.estado !== "pendiente_aprobacion" || reserva.ocupaCupo) return fallo("estado_invalido");
  if (!texto(motivo, 300)) return fallo("motivo_requerido");
  return exito({
    reserva: {
      ...reserva,
      estado: "rechazada",
      ocupaCupo: false,
      motivoRechazo: texto(motivo, 300),
      actualizadaEn: ahora.toISOString(),
    },
  });
}

export function prepararLiberacion({ reserva, agenda, estado, motivo, ahora = new Date() }) {
  if (!reserva) return fallo("no_encontrada");
  if (!["cancelada", "no_asistio", "atendida", "rechazada"].includes(estado)) return fallo("estado_invalido");
  if (reserva.estado === estado && reserva.ocupaCupo !== true) return exito({ idempotente: true, reserva, agenda });
  if (estado === "no_asistio" && reserva.estado !== "aprobada") return fallo("estado_invalido");
  if (estado === "cancelada" && !["pendiente_aprobacion", "aprobada"].includes(reserva.estado) && reserva.estado !== "cancelada") {
    return fallo("estado_invalido");
  }
  if ((estado === "cancelada" || estado === "no_asistio") && !texto(motivo, 300)) return fallo("motivo_requerido");
  if (reserva.ocupaCupo !== true) {
    return exito({
      reserva: {
        ...reserva,
        estado,
        ocupaCupo: false,
        motivoCancelacion: estado === "cancelada" ? texto(motivo, 300) : reserva.motivoCancelacion || "",
        actualizadaEn: ahora.toISOString(),
      },
      agenda,
      tocaAgenda: false,
    });
  }
  if (!agenda || agenda.fecha !== reserva.fecha) return fallo("cupo_inconsistente");
  const siguienteAgenda = clonar(agenda);
  for (const slot of reserva.slots || []) {
    if ((siguienteAgenda.slots[slot] || 0) <= 0) return fallo("cupo_inconsistente");
    siguienteAgenda.slots[slot] -= 1;
  }
  siguienteAgenda.lockReservaId = reserva.id;
  siguienteAgenda.actualizadoEn = ahora.toISOString();
  return exito({
    reserva: {
      ...reserva,
      estado,
      ocupaCupo: false,
      motivoCancelacion: estado === "cancelada" ? texto(motivo, 300) : reserva.motivoCancelacion || "",
      actualizadaEn: ahora.toISOString(),
    },
    agenda: siguienteAgenda,
    tocaAgenda: true,
  });
}

export function prepararReprogramacion({ reserva, agendaOrigen, agendaDestino, fecha, hora, config, ahora = new Date() }) {
  if (!reserva) return fallo("no_encontrada");
  if (!["pendiente_aprobacion", "aprobada"].includes(reserva.estado)) return fallo("estado_invalido");
  const horario = validarHorarioReserva({
    fecha,
    hora,
    duracionMinutos: reserva.duracionMinutos,
    config,
    ahora,
  });
  if (!horario.ok) return horario;
  if (reserva.fecha === fecha && reserva.hora === hora) return exito({ idempotente: true, reserva });
  const mismaFecha = reserva.fecha === fecha;
  const origen = agendaOrigen?.fecha === reserva.fecha ? clonar(agendaOrigen) : agendaVacia(reserva.fecha);
  let destino = mismaFecha ? origen : agendaDestino?.fecha === fecha ? clonar(agendaDestino) : agendaVacia(fecha);
  if (reserva.ocupaCupo) {
    for (const slot of reserva.slots || []) {
      if ((origen.slots[slot] || 0) <= 0) return fallo("cupo_inconsistente");
      origen.slots[slot] -= 1;
    }
    if (mismaFecha) destino = origen;
    for (const slot of horario.slots) {
      if ((destino.slots[slot] || 0) >= config.capacidadSimultanea) {
        return fallo("sin_capacidad", { hora: horaDesdeClave(slot) });
      }
    }
    for (const slot of horario.slots) destino.slots[slot] += 1;
    origen.lockReservaId = reserva.id;
    destino.lockReservaId = reserva.id;
    origen.actualizadoEn = ahora.toISOString();
    destino.actualizadoEn = ahora.toISOString();
  }
  return exito({
    reserva: {
      ...reserva,
      fecha,
      hora,
      slots: reserva.ocupaCupo ? horario.slots : [],
      finMinutos: horario.finMinutos,
      inicioMinutos: horario.inicioMinutos,
      reprogramadaEn: ahora.toISOString(),
      actualizadaEn: ahora.toISOString(),
    },
    agendaOrigen: origen,
    agendaDestino: destino,
    mismaFecha,
    tocaAgenda: reserva.ocupaCupo === true,
  });
}

export function elegirEspacio(espacios, reservaId) {
  const lista = [...(espacios || [])].sort((a, b) => a.numero - b.numero);
  const reservado = lista.find((e) => e.estado === "reservado" && e.reservaId === reservaId);
  if (reservado) return exito({ espacio: reservado });
  const libre = lista.find((e) => e.estado === "disponible");
  if (!libre) return fallo("sin_espacio");
  return exito({ espacio: libre });
}

export function puedeTomarEspacio(espacio, reservaId) {
  if (!espacio) return false;
  if (espacio.estado === "disponible") return true;
  return espacio.estado === "reservado" && espacio.reservaId === reservaId;
}

export function resumenVehiculo(vehiculo) {
  const tipo = TIPOS_VEHICULO.find((t) => t.id === vehiculo.tipo)?.nombre || vehiculo.tipo;
  const placa = vehiculo.placa ? ` · ${vehiculo.placa}` : "";
  return `${vehiculo.marca} ${vehiculo.modelo} ${vehiculo.anio} · ${tipo} · ${vehiculo.color}${placa}`;
}

export function prepararOrdenNueva({ numero, reserva, vehiculo, cliente, espacio, responsable, ahora = new Date(), origen = "reserva" }) {
  const servicios = (reserva.servicios || []).map((l) => ({
    servicioId: l.servicioId,
    nombre: l.nombre,
    precioCentavos: l.precioCentavos,
    duracionMinutos: l.duracionMinutos,
    categoria: l.categoria || "servicio",
  }));
  const orden = {
    establecimientoId: ESTABLECIMIENTO_ID,
    numero,
    origen,
    reservaId: reserva.id || null,
    clienteUid: cliente.uid || reserva.clienteUid,
    clienteNombre: cliente.nombre || reserva.clienteNombre,
    clienteTelefono: cliente.telefono || reserva.clienteTelefono || "",
    vehiculoId: vehiculo.id,
    vehiculoResumen: resumenVehiculo(vehiculo),
    vehiculo: {
      marca: vehiculo.marca,
      modelo: vehiculo.modelo,
      anio: vehiculo.anio,
      tipo: vehiculo.tipo,
      color: vehiculo.color,
      placa: vehiculo.placa || "",
    },
    servicios,
    adicionales: [],
    descuentoCentavos: reserva.descuentoCentavos || 0,
    motivoDescuento: reserva.motivoCortesia || "",
    subtotalServiciosCentavos: reserva.subtotalCentavos,
    adicionalesCentavos: 0,
    totalCentavos: reserva.totalCentavos,
    totalPagadoCentavos: 0,
    saldoCentavos: reserva.totalCentavos,
    estadoPago: reserva.totalCentavos === 0 ? "sin_cargo" : "pendiente",
    estado: "recibida",
    espacioId: String(espacio.numero),
    ingresoEn: ahora.toISOString(),
    responsableUid: responsable.uid,
    responsableNombre: responsable.nombre,
    inspeccion: null,
    observacionRecepcion: reserva.observaciones || "",
    revisionFinal: "",
    entregaSinPagoAutorizada: false,
    motivoEntregaSinPago: "",
    fechaGuatemala: fechaGuatemala(ahora),
    mesGuatemala: mesGuatemala(ahora),
    creadaEn: ahora.toISOString(),
    actualizadaEn: ahora.toISOString(),
  };
  const cuenta = recalcularCuenta(orden);
  if (!cuenta.ok) return cuenta;
  Object.assign(orden, cuenta.campos);
  const espacioSiguiente = {
    ...espacio,
    estado: "ocupado",
    reservaId: reserva.id || null,
    ordenId: null,
    clienteNombre: orden.clienteNombre,
    vehiculoResumen: orden.vehiculoResumen,
    servicioResumen: servicios.map((s) => s.nombre).join(", "),
    ingresoEn: orden.ingresoEn,
    responsableUid: responsable.uid,
    responsableNombre: responsable.nombre,
    actualizadoEn: ahora.toISOString(),
  };
  return exito({ orden, espacio: espacioSiguiente });
}

export function recalcularCuenta(orden) {
  const servicios = (orden.servicios || []).reduce((s, l) => s + l.precioCentavos, 0);
  const adicionales = (orden.adicionales || []).reduce((s, l) => s + l.precioCentavos, 0);
  const descuento = orden.descuentoCentavos || 0;
  if (!Number.isInteger(descuento) || descuento < 0 || descuento > servicios + adicionales) return fallo("descuento_invalido");
  const total = servicios + adicionales - descuento;
  const pagado = orden.totalPagadoCentavos || 0;
  if (pagado < 0 || pagado > total) return fallo("descuento_bajo_pagado");
  const saldo = total - pagado;
  let estadoPago = "pendiente";
  if (total === 0) estadoPago = "sin_cargo";
  else if (pagado === 0) estadoPago = "pendiente";
  else if (pagado < total) estadoPago = "parcial";
  else estadoPago = "pagado";
  return exito({
    campos: {
      subtotalServiciosCentavos: servicios,
      adicionalesCentavos: adicionales,
      totalCentavos: total,
      saldoCentavos: saldo,
      estadoPago,
    },
  });
}

export function puedeTransicionar(orden, destino, rol) {
  const mapa = TRANSICIONES_POR_ROL[rol] || SIN_TRANSICION;
  return (mapa[orden?.estado] || []).includes(destino);
}

export function prepararTransicion({ orden, destino, rol, motivo = "", ahora = new Date() }) {
  if (!orden) return fallo("no_encontrada");
  if (orden.estado === destino) return exito({ idempotente: true, orden });
  if (!puedeTransicionar(orden, destino, rol)) return fallo(rol === "operador" || rol === "caja" || rol === "cliente" ? "sin_permiso" : "estado_invalido");
  if ((destino === "cancelada" || destino === "entregado") && !texto(motivo, 300) && destino === "cancelada") {
    return fallo("motivo_requerido");
  }
  if (destino === "entregado") {
    const pagada = orden.estadoPago === "pagado" || orden.estadoPago === "sin_cargo";
    if (!pagada && orden.entregaSinPagoAutorizada !== true) return fallo("saldo_pendiente");
    if (!pagada && rol !== "administrador") return fallo("sin_permiso");
  }
  return exito({
    orden: {
      ...orden,
      estado: destino,
      motivoCancelacion: destino === "cancelada" ? texto(motivo, 300) : orden.motivoCancelacion || "",
      entregadaEn: destino === "entregado" ? ahora.toISOString() : orden.entregadaEn || null,
      canceladaEn: destino === "cancelada" ? ahora.toISOString() : orden.canceladaEn || null,
      actualizadaEn: ahora.toISOString(),
    },
    liberaCupo: destino === "entregado" || destino === "cancelada",
    liberaEspacio: destino === "entregado" || destino === "cancelada",
  });
}

export function prepararAutorizacionSinPago(orden, motivo, rol) {
  if (rol !== "administrador") return fallo("sin_permiso");
  if (!orden) return fallo("no_encontrada");
  if (orden.estado === "entregado" || orden.estado === "cancelada") return fallo("estado_invalido");
  if (!texto(motivo, 300)) return fallo("motivo_requerido");
  if (orden.saldoCentavos <= 0) return fallo("estado_invalido");
  return exito({
    orden: {
      ...orden,
      entregaSinPagoAutorizada: true,
      motivoEntregaSinPago: texto(motivo, 300),
    },
  });
}

export function prepararInspeccion(orden, datos, rol) {
  if (!puede(rol, "orden.inspeccion")) return fallo("sin_permiso");
  if (!orden) return fallo("no_encontrada");
  if (!["recibida", "en_inspeccion"].includes(orden.estado)) return fallo("inspeccion_bloqueada");
  const inspeccion = {
    rayones: texto(datos.rayones, 500),
    golpes: texto(datos.golpes, 500),
    danos: texto(datos.danos, 500),
    objetos: texto(datos.objetos, 500),
    condicionGeneral: texto(datos.condicionGeneral, 40) || "no_indicada",
    observacionesCliente: texto(datos.observacionesCliente, 500),
    registradaEn: datos.registradaEn,
  };
  if (!["buena", "regular", "deteriorada", "no_indicada"].includes(inspeccion.condicionGeneral)) {
    return fallo("datos_incompletos");
  }
  return exito({ inspeccion });
}

export function prepararAdicional(orden, datos, rol, ahora = new Date()) {
  if (!puede(rol, "orden.recibir") && !puede(rol, "descuentos.aplicar")) return fallo("sin_permiso");
  if (!orden || ["entregado", "cancelada"].includes(orden.estado)) return fallo("estado_invalido");
  const nombre = texto(datos.nombre, 80);
  if (!nombre || !Number.isInteger(datos.precioCentavos) || datos.precioCentavos < 0) return fallo("adicional_invalido");
  if (datos.precioCentavos === 0 && !texto(datos.motivo, 200)) return fallo("cortesia_sin_motivo");
  const adicionales = [
    ...(orden.adicionales || []),
    {
      id: datos.id,
      nombre,
      precioCentavos: datos.precioCentavos,
      motivo: texto(datos.motivo, 200),
      agregadoPor: datos.uid,
      agregadoEn: ahora.toISOString(),
    },
  ];
  const cuenta = recalcularCuenta({ ...orden, adicionales });
  if (!cuenta.ok) return cuenta;
  return exito({ orden: { ...orden, adicionales, ...cuenta.campos, actualizadaEn: ahora.toISOString() } });
}

export function prepararDescuento(orden, descuentoCentavos, motivo, rol, ahora = new Date()) {
  if (!puede(rol, "descuentos.aplicar")) return fallo("sin_permiso");
  if (!orden || ["entregado", "cancelada"].includes(orden.estado)) return fallo("estado_invalido");
  if (!texto(motivo, 300)) return fallo("motivo_requerido");
  const cuenta = recalcularCuenta({ ...orden, descuentoCentavos });
  if (!cuenta.ok) return cuenta;
  return exito({
    orden: {
      ...orden,
      descuentoCentavos,
      motivoDescuento: texto(motivo, 300),
      ...cuenta.campos,
      actualizadaEn: ahora.toISOString(),
    },
  });
}

export function prepararPago({ orden, pagoExistente, montoCentavos, metodo, config, caja, responsable, idempotencyKey, ahora = new Date(), comprobante = "" }) {
  if (pagoExistente) {
    if (pagoExistente.montoCentavos !== montoCentavos || pagoExistente.ordenId !== orden.id || pagoExistente.anulado === true) {
      return fallo("idempotencia_distinta");
    }
    return exito({ idempotente: true, orden, pago: pagoExistente, caja });
  }
  if (!orden) return fallo("no_encontrada");
  if (orden.estado === "cancelada") return fallo("orden_cancelada");
  if (!Number.isInteger(montoCentavos) || montoCentavos <= 0) return fallo("monto_invalido");
  if (montoCentavos > orden.saldoCentavos) return fallo("excede_saldo");
  const metodoCfg = (config.metodosPago || []).find((m) => m.id === metodo && m.activo);
  if (!metodoCfg) return fallo("metodo_invalido");
  if (!caja || caja.estado !== "abierta") return fallo("caja_cerrada");
  const totalPagado = orden.totalPagadoCentavos + montoCentavos;
  const cuenta = recalcularCuenta({ ...orden, totalPagadoCentavos: totalPagado });
  if (!cuenta.ok) return cuenta;
  const pago = {
    ordenId: orden.id,
    ordenNumero: orden.numero,
    clienteUid: orden.clienteUid,
    montoCentavos,
    metodo,
    afectaCaja: metodoCfg.afectaCaja === true,
    comprobante: texto(comprobante, 80),
    idempotencyKey,
    anulado: false,
    registradoPor: responsable.uid,
    registradoNombre: responsable.nombre,
    fechaGuatemala: fechaGuatemala(ahora),
    mesGuatemala: mesGuatemala(ahora),
    sesionCajaId: caja.sesionId,
    creadaEn: ahora.toISOString(),
  };
  let cajaSiguiente = caja;
  let movimiento = null;
  if (pago.afectaCaja) {
    cajaSiguiente = {
      ...caja,
      ingresosEfectivoCentavos: (caja.ingresosEfectivoCentavos || 0) + montoCentavos,
      actualizadoEn: ahora.toISOString(),
    };
    movimiento = {
      tipo: "ingreso",
      origen: "pago",
      montoCentavos,
      metodo,
      referencia: `Orden ${String(orden.numero).padStart(6, "0")}`,
      pagoId: idempotencyKey,
      ordenId: orden.id,
      sesionId: caja.sesionId,
      responsableUid: responsable.uid,
      responsableNombre: responsable.nombre,
      fechaGuatemala: pago.fechaGuatemala,
      creadaEn: ahora.toISOString(),
    };
  }
  return exito({
    orden: { ...orden, totalPagadoCentavos: totalPagado, ...cuenta.campos, ultimoPagoId: idempotencyKey, actualizadaEn: ahora.toISOString() },
    pago,
    caja: cajaSiguiente,
    movimiento,
  });
}

export function prepararAnulacionPago({ orden, pago, caja, motivo, ahora = new Date(), responsable }) {
  if (!pago || !orden) return fallo("no_encontrada");
  if (pago.ordenId !== orden.id) return fallo("pago_sesion_ajena");
  if (pago.anulado === true) return fallo("ya_anulado");
  if (!texto(motivo, 300)) return fallo("motivo_requerido");
  if (!caja || caja.estado !== "abierta") return fallo("caja_cerrada");
  const totalPagado = orden.totalPagadoCentavos - pago.montoCentavos;
  if (totalPagado < 0) return fallo("cupo_inconsistente");
  const cuenta = recalcularCuenta({ ...orden, totalPagadoCentavos: totalPagado });
  if (!cuenta.ok) return cuenta;
  const mismaSesion = pago.sesionCajaId === caja.sesionId;
  let cajaSiguiente = caja;
  let movimiento = null;
  if (pago.afectaCaja) {
    if (mismaSesion) {
      cajaSiguiente = {
        ...caja,
        ingresosEfectivoCentavos: (caja.ingresosEfectivoCentavos || 0) - pago.montoCentavos,
        actualizadoEn: ahora.toISOString(),
      };
      if (cajaSiguiente.ingresosEfectivoCentavos < 0) return fallo("caja_efectivo_insuficiente");
    } else {
      const esperado = efectivoEsperado(caja);
      if (pago.montoCentavos > esperado) return fallo("caja_efectivo_insuficiente");
      cajaSiguiente = {
        ...caja,
        egresosCentavos: (caja.egresosCentavos || 0) + pago.montoCentavos,
        actualizadoEn: ahora.toISOString(),
      };
    }
    movimiento = {
      tipo: "egreso",
      origen: mismaSesion ? "anulacion_pago" : "ajuste_anulacion",
      montoCentavos: pago.montoCentavos,
      metodo: pago.metodo,
      referencia: `Anulación pago orden ${String(orden.numero).padStart(6, "0")}`,
      pagoId: pago.id,
      ordenId: orden.id,
      sesionId: caja.sesionId,
      responsableUid: responsable.uid,
      responsableNombre: responsable.nombre,
      fechaGuatemala: fechaGuatemala(ahora),
      creadaEn: ahora.toISOString(),
      motivo: texto(motivo, 300),
    };
  }
  return exito({
    orden: { ...orden, totalPagadoCentavos: totalPagado, ...cuenta.campos, ultimoPagoId: pago.id, actualizadaEn: ahora.toISOString() },
    pago: {
      ...pago,
      anulado: true,
      anuladoEn: ahora.toISOString(),
      motivoAnulacion: texto(motivo, 300),
      anuladoPor: responsable.uid,
    },
    caja: cajaSiguiente,
    movimiento,
  });
}

export function efectivoEsperado(caja) {
  return (caja?.fondoInicialCentavos || 0) + (caja?.ingresosEfectivoCentavos || 0) - (caja?.egresosCentavos || 0);
}

export function prepararAperturaCaja({ cajaActual, fondoInicialCentavos, responsable, ahora = new Date(), sesionId }) {
  if (cajaActual?.estado === "abierta") return fallo("caja_abierta");
  if (!Number.isInteger(fondoInicialCentavos) || fondoInicialCentavos < 0) return fallo("caja_monto_invalido");
  return exito({
    caja: {
      estado: "abierta",
      sesionId,
      fondoInicialCentavos,
      ingresosEfectivoCentavos: 0,
      egresosCentavos: 0,
      abiertaPor: responsable.uid,
      abiertaNombre: responsable.nombre,
      abiertaEn: ahora.toISOString(),
      fechaGuatemala: fechaGuatemala(ahora),
      cerradaEn: null,
      totalEsperadoCentavos: null,
      totalContadoCentavos: null,
      diferenciaCentavos: null,
      actualizadoEn: ahora.toISOString(),
    },
  });
}

export function prepararMovimientoCaja({ caja, tipo, montoCentavos, motivo, responsable, ahora = new Date(), id }) {
  if (!caja || caja.estado !== "abierta") return fallo("caja_cerrada");
  if (tipo !== "ingreso" && tipo !== "egreso") return fallo("caja_monto_invalido");
  if (!Number.isInteger(montoCentavos) || montoCentavos <= 0) return fallo("caja_monto_invalido");
  if (!texto(motivo, 200)) return fallo("motivo_requerido");
  if (tipo === "egreso" && montoCentavos > efectivoEsperado(caja)) return fallo("caja_efectivo_insuficiente");
  const cajaSiguiente = {
    ...caja,
    ingresosEfectivoCentavos: caja.ingresosEfectivoCentavos + (tipo === "ingreso" ? montoCentavos : 0),
    egresosCentavos: caja.egresosCentavos + (tipo === "egreso" ? montoCentavos : 0),
    actualizadoEn: ahora.toISOString(),
  };
  return exito({
    caja: cajaSiguiente,
    movimiento: {
      id,
      tipo,
      origen: "manual",
      montoCentavos,
      referencia: texto(motivo, 200),
      sesionId: caja.sesionId,
      responsableUid: responsable.uid,
      responsableNombre: responsable.nombre,
      fechaGuatemala: fechaGuatemala(ahora),
      creadaEn: ahora.toISOString(),
      motivo: texto(motivo, 200),
    },
  });
}

export function prepararCierreCaja({ caja, totalContadoCentavos, responsable, ahora = new Date(), observacion = "" }) {
  if (!caja || caja.estado !== "abierta") return fallo("caja_cerrada");
  if (!Number.isInteger(totalContadoCentavos) || totalContadoCentavos < 0) return fallo("total_contado_invalido");
  const esperado = efectivoEsperado(caja);
  return exito({
    caja: {
      ...caja,
      estado: "cerrada",
      totalEsperadoCentavos: esperado,
      totalContadoCentavos,
      diferenciaCentavos: totalContadoCentavos - esperado,
      observacionCierre: texto(observacion, 300),
      cerradaPor: responsable.uid,
      cerradaNombre: responsable.nombre,
      cerradaEn: ahora.toISOString(),
      actualizadoEn: ahora.toISOString(),
    },
  });
}

export function prepararEvaluacion({ orden, evaluacionExistente, datos, clienteUid }) {
  if (evaluacionExistente) return fallo("evaluacion_duplicada");
  if (!orden || orden.estado !== "entregado") return fallo("orden_no_entregada");
  if (orden.clienteUid !== clienteUid) return fallo("sin_permiso");
  const atencion = Number(datos.calificacionAtencion);
  const servicio = Number(datos.calificacionServicio);
  if (![1, 2, 3, 4, 5].includes(atencion) || ![1, 2, 3, 4, 5].includes(servicio)) return fallo("datos_incompletos");
  return exito({
    evaluacion: {
      ordenId: orden.id,
      clienteUid,
      calificacionAtencion: atencion,
      calificacionServicio: servicio,
      comentario: texto(datos.comentario, 1000),
      inconveniente: texto(datos.inconveniente, 500),
      creadaEn: datos.creadaEn,
    },
  });
}

export function validarNuevaCapacidad({ capacidad, bahiasNoDisponibles }) {
  if (!Number.isInteger(capacidad) || capacidad < 1 || capacidad > 8) return fallo("capacidad_invalida");
  if (bahiasNoDisponibles > capacidad) return fallo("capacidad_menor_que_ocupacion");
  return exito();
}

export function transicionEspacio(espacio, destino, { rol, reservaId = null, motivo = "" } = {}) {
  if (!espacio) return fallo("no_encontrada");
  const permitido = {
    disponible: ["reservado", "ocupado"],
    reservado: ["disponible", "ocupado"],
    ocupado: ["pendiente_liberacion"],
    pendiente_liberacion: ["en_limpieza"],
    en_limpieza: ["disponible"],
  };
  const transicionNormal = (permitido[espacio.estado] || []).includes(destino);
  const forzar = !transicionNormal && destino === "disponible" && rol === "administrador" && espacio.estado !== "disponible";
  if (!transicionNormal && !forzar) return fallo("estado_invalido");
  if (forzar && !texto(motivo, 300)) return fallo("motivo_requerido");
  if (destino === "reservado" && !reservaId) return fallo("datos_incompletos");
  return exito({ forzar });
}

export function progresoOrden(estado) {
  return {
    recibida: 15,
    en_inspeccion: 30,
    en_proceso: 60,
    en_revision_final: 82,
    listo_para_entregar: 95,
    entregado: 100,
    cancelada: 0,
  }[estado] ?? 0;
}

export function minutosTranscurridos(ingresoEn, ahora = new Date()) {
  if (!ingresoEn) return 0;
  const ms = ahora.getTime() - new Date(ingresoEn).getTime();
  if (!Number.isFinite(ms) || ms < 0) return 0;
  return Math.floor(ms / 60000);
}

export function estadoVisible(reserva, orden) {
  if (orden?.estado) return orden.estado;
  if (!reserva) return null;
  if (reserva.estado === "aprobada") return "reserva_aprobada";
  if (reserva.estado === "pendiente_aprobacion") return "pendiente_aprobacion";
  return reserva.estado;
}

export function esClienteFrecuente(serviciosEntregados, config = CONFIG_INICIAL) {
  return (serviciosEntregados || 0) >= (config.visitasParaFrecuente || 5);
}

export function recordatorioPendiente(ultimaEntregaIso, config = CONFIG_INICIAL, ahora = new Date()) {
  if (!ultimaEntregaIso) return false;
  const dias = config.diasRecordatorio || 30;
  const limite = new Date(ultimaEntregaIso).getTime() + dias * 86400000;
  return ahora.getTime() >= limite;
}

export function aplicarSnapshotAunqueCambieCatalogo(orden, servicioActual) {
  const linea = orden.servicios.find((l) => l.servicioId === servicioActual.id);
  if (!linea) return null;
  return linea.precioCentavos;
}

export function validarImagen(archivo) {
  if (!archivo) return fallo("datos_incompletos");
  const tipo = archivo.type || "";
  if (!tipo.startsWith("image/")) return fallo("foto_tipo");
  if (archivo.size > 4.5 * 1024 * 1024) return fallo("foto_grande");
  return exito();
}

export function enlaceWhatsapp(numero, textoMensaje) {
  const destino = String(numero || "").replace(/\D/g, "");
  return `https://wa.me/${destino}?text=${encodeURIComponent(textoMensaje || "")}`;
}

export function formatoQuetzales(centavos) {
  if (centavos === null || centavos === undefined) return "Por confirmar";
  const valor = centavos / 100;
  return new Intl.NumberFormat("es-GT", { style: "currency", currency: "GTQ" }).format(valor);
}

export function numeroOrden(numero) {
  return `OT-${String(numero).padStart(6, "0")}`;
}

export function crearEvento({ id, entidad, entidadId, clienteUid = null, accion, resumen, uid, ahora = new Date() }) {
  return {
    id,
    establecimientoId: ESTABLECIMIENTO_ID,
    entidad,
    entidadId,
    clienteUid,
    accion,
    resumen: texto(resumen, 300),
    uid: uid || null,
    en: ahora.toISOString(),
  };
}

export function crearAuditoria({ id, accion, entidad, entidadId, uid, rol, resumen, ahora = new Date() }) {
  return {
    id,
    establecimientoId: ESTABLECIMIENTO_ID,
    accion,
    entidad,
    entidadId,
    uid,
    rol,
    resumen: texto(resumen, 400),
    en: ahora.toISOString(),
  };
}

export function crearNotificacion({ id, destinatarioUid, tipo, titulo, cuerpo, entidad, entidadId, ahora = new Date() }) {
  return {
    id,
    establecimientoId: ESTABLECIMIENTO_ID,
    destinatarioUid,
    tipo,
    titulo: texto(titulo, 120),
    cuerpo: texto(cuerpo, 400),
    entidad,
    entidadId,
    leida: false,
    canal: "interno",
    enviadaPorWhatsapp: false,
    creadaEn: ahora.toISOString(),
  };
}

export function indicadoresDashboard({ espacios, reservas, ordenes, metricaDia, metricaMes, servicios }) {
  const listaEspacios = espacios || [];
  const ocupadosFisicos = listaEspacios.filter((e) => e.estado !== "disponible").length;
  const enLimpieza = listaEspacios.filter((e) => e.estado === "en_limpieza").length;
  const capacidad = listaEspacios.length;
  const ordenesActivas = (ordenes || []).filter((o) => !["entregado", "cancelada"].includes(o.estado));
  return {
    vehiculosDentro: listaEspacios.filter((e) => ["ocupado", "pendiente_liberacion", "en_limpieza"].includes(e.estado)).length,
    capacidad,
    espaciosOcupados: ocupadosFisicos,
    espaciosDisponibles: listaEspacios.filter((e) => e.estado === "disponible").length,
    enLimpieza,
    reservasPendientes: (reservas || []).filter((r) => r.estado === "pendiente_aprobacion").length,
    reservasAprobadas: (reservas || []).filter((r) => r.estado === "aprobada").length,
    serviciosEnProceso: ordenesActivas.filter((o) => ["en_proceso", "en_inspeccion", "en_revision_final", "recibida"].includes(o.estado)).length,
    vehiculosListos: (ordenes || []).filter((o) => o.estado === "listo_para_entregar").length,
    finalizadosHoy: metricaDia?.entregas || 0,
    ingresosDiaCentavos: metricaDia?.ingresosCentavos || 0,
    ingresosMesCentavos: metricaMes?.ingresosCentavos || 0,
    cancelacionesMes: metricaMes?.cancelaciones || 0,
    serviciosVendidos: servicios || [],
    promedioVentaCentavos: metricaMes?.entregas ? Math.round((metricaMes.ingresosCentavos || 0) / metricaMes.entregas) : 0,
  };
}

export function sumarMetricaIngreso(metrica, monto, fecha) {
  const base = metrica || { ingresosCentavos: 0, entregas: 0, cancelaciones: 0, fecha };
  return { ...base, ingresosCentavos: (base.ingresosCentavos || 0) + monto };
}

export function texto(valor, max) {
  return String(valor ?? "").trim().slice(0, max);
}

export function prepararGasto(datos) {
  const montoCentavos = datos?.montoCentavos;
  const categoria = texto(datos?.categoria, 40);
  const descripcion = texto(datos?.descripcion, 200);
  if (!Number.isInteger(montoCentavos) || montoCentavos <= 0) return fallo("monto_invalido");
  if (!categoria || !descripcion) return fallo("datos_incompletos");
  return exito({ gasto: { montoCentavos, categoria, descripcion } });
}

export function prepararMovimientoInventario(datos) {
  const cantidad = datos?.cantidad;
  const tipo = datos?.tipo;
  if (!["entrada", "salida", "ajuste"].includes(tipo)) return fallo("datos_incompletos");
  if (!Number.isInteger(cantidad) || cantidad <= 0) return fallo("datos_incompletos");
  const actual = Number.isInteger(datos?.existencia) ? datos.existencia : 0;
  const siguiente = tipo === "salida" ? actual - cantidad : tipo === "ajuste" ? cantidad : actual + cantidad;
  if (siguiente < 0) return fallo("existencia_insuficiente");
  const minimo = Number.isInteger(datos?.minimo) ? datos.minimo : 0;
  return exito({ existencia: siguiente, bajo: siguiente <= minimo });
}

export function enlaceResena(valor) {
  const enlace = texto(valor, 400);
  if (!enlace) return exito({ enlace: "" });
  try {
    const url = new URL(enlace);
    const host = url.hostname;
    const permitido = url.protocol === "https:" && (host === "maps.app.goo.gl" || host === "goo.gl" || host === "maps.google.com" || host.endsWith(".google.com"));
    if (!permitido) return fallo("enlace_resena_invalido");
    return exito({ enlace });
  } catch {
    return fallo("enlace_resena_invalido");
  }
}

export function prepararCanje(datos) {
  if (datos?.yaCanjeado) return fallo("canje_duplicado");
  const visitas = datos?.visitas || 0;
  const umbral = datos?.umbral || 0;
  if (!Number.isInteger(umbral) || umbral < 1) return fallo("datos_incompletos");
  if (visitas < umbral) return fallo("visitas_insuficientes");
  return exito({ visitas });
}

function clonar(valor) {
  return JSON.parse(JSON.stringify(valor));
}

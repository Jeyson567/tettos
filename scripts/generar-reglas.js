import { writeFileSync } from "node:fs";
import { CLAVES_CUPO } from "../js/domain.js";

const revisa = (nombre) => Array.from({ length: 8 }, (_, i) => `(${nombre}.size() < ${i + 1} || slotDelta(${nombre}[${i}], antes, despues, limite, fecha))`).join("\n        && ");

const reglas = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function firmado() { return request.auth != null; }
    function usuario(uid) { return get(/databases/$(database)/documents/usuarios/$(uid)).data; }
    function rol() {
      return firmado() && exists(/databases/$(database)/documents/usuarios/$(request.auth.uid))
        ? usuario(request.auth.uid).role : "";
    }
    function esAdmin() { return rol() == "administrador"; }
    function esRecepcion() { return rol() in ["administrador", "recepcion"]; }
    function esOperador() { return rol() in ["administrador", "recepcion", "operador"]; }
    function esCaja() { return rol() in ["administrador", "caja"]; }
    function esPersonal() { return rol() in ["administrador", "recepcion", "operador", "caja"]; }
    function dueno(uid) { return firmado() && request.auth.uid == uid; }

    function tarifaDoc() { return get(/databases/$(database)/documents/tarifas/vigentes).data.servicios; }
    function precioTipo(servicio, tipo) {
      return tipo in servicio.preciosPorTipo ? servicio.preciosPorTipo[tipo] : servicio.precioCentavos;
    }
    function lineaOk(linea, tipo, tarifas) {
      let servicio = tarifas[linea.servicioId];
      let precio = precioTipo(servicio, tipo);
      return servicio.activo == true
        && (servicio.tiposVehiculo.size() == 0 || servicio.tiposVehiculo.hasAny([tipo]))
        && linea.nombre == servicio.nombre
        && linea.duracionMinutos == servicio.duracionMinutos
        && (
          (precio == null && linea.porConfirmar == true && linea.precioCentavos == null)
          || (precio == -1 && linea.porConfirmar == true && linea.precioCentavos == null)
          || (servicio.precioDesde == true && precio is int && precio >= 0 && linea.porConfirmar == true && linea.precioCatalogoCentavos == precio && linea.precioCentavos == null)
          || (servicio.precioDesde != true && precio is int && precio >= 0 && linea.porConfirmar == false && linea.precioCentavos == precio && linea.precioCatalogoCentavos == precio)
        );
    }
    function lineasOk(tipo) {
      let n = request.resource.data.servicios.size();
      let tarifas = tarifaDoc();
      return n >= 1 && n <= 8
        && lineaOk(request.resource.data.servicios[0], tipo, tarifas)
        && (n < 2 || lineaOk(request.resource.data.servicios[1], tipo, tarifas))
        && (n < 3 || lineaOk(request.resource.data.servicios[2], tipo, tarifas))
        && (n < 4 || lineaOk(request.resource.data.servicios[3], tipo, tarifas))
        && (n < 5 || lineaOk(request.resource.data.servicios[4], tipo, tarifas))
        && (n < 6 || lineaOk(request.resource.data.servicios[5], tipo, tarifas))
        && (n < 7 || lineaOk(request.resource.data.servicios[6], tipo, tarifas))
        && (n < 8 || lineaOk(request.resource.data.servicios[7], tipo, tarifas));
    }
    function duracionOk() {
      let n = request.resource.data.servicios.size();
      return request.resource.data.duracionMinutos
        == request.resource.data.servicios[0].duracionMinutos
        + (n > 1 ? request.resource.data.servicios[1].duracionMinutos : 0)
        + (n > 2 ? request.resource.data.servicios[2].duracionMinutos : 0)
        + (n > 3 ? request.resource.data.servicios[3].duracionMinutos : 0)
        + (n > 4 ? request.resource.data.servicios[4].duracionMinutos : 0)
        + (n > 5 ? request.resource.data.servicios[5].duracionMinutos : 0)
        + (n > 6 ? request.resource.data.servicios[6].duracionMinutos : 0)
        + (n > 7 ? request.resource.data.servicios[7].duracionMinutos : 0);
    }
    function bloqueoCoherente(reservaId) {
      return request.resource.data.bloqueoId is string
        && request.resource.data.horaClave is string
        && request.resource.data.hora.matches("^[0-2][0-9]:[0-5][0-9]$")
        && request.resource.data.hora.split(":")[0] + request.resource.data.hora.split(":")[1] == request.resource.data.horaClave
        && request.resource.data.bloqueoId == request.resource.data.clienteUid + "_" + request.resource.data.vehiculoId + "_" + request.resource.data.fecha + "_" + request.resource.data.horaClave
        && getAfter(/databases/$(database)/documents/bloqueos/$(request.resource.data.bloqueoId)).data.reservaId == reservaId;
    }
    function slotDelta(hora, antes, despues, limite, fecha) {
      let estaba = antes != null && antes.ocupaCupo == true && antes.fecha == fecha && antes.slots.hasAny([hora]);
      let queda = despues.ocupaCupo == true && despues.fecha == fecha && despues.slots.hasAny([hora]);
      let base = resource == null ? 0 : resource.data.slots[hora];
      let esperado = estaba && queda ? base : queda ? base + 1 : estaba ? base - 1 : base;
      return request.resource.data.slots[hora] is int
        && request.resource.data.slots[hora] == esperado
        && esperado >= 0
        && esperado <= limite;
    }
    function agendaValida(fecha) {
      let id = request.resource.data.lockReservaId;
      let antes = exists(/databases/$(database)/documents/reservas/$(id))
        ? get(/databases/$(database)/documents/reservas/$(id)).data : null;
      let despues = getAfter(/databases/$(database)/documents/reservas/$(id)).data;
      let limite = get(/databases/$(database)/documents/config/negocio).data.capacidadSimultanea;
      return id is string
        && despues.id == id
        && despues.slots.size() >= 1
        && despues.slots.size() <= 8
        && ${revisa("despues.slots")}
        && (antes == null || antes.fecha != fecha || antes.slots.size() > 8 || (${revisa("antes.slots")}))
        && (resource == null
          || request.resource.data.slots.diff(resource.data.slots).affectedKeys().hasOnly(despues.slots)
          || (antes != null && request.resource.data.slots.diff(resource.data.slots).affectedKeys().hasOnly(antes.slots)));
    }
    function agendasOk() {
      let antes = resource.data.ocupaCupo == true;
      let despues = request.resource.data.ocupaCupo == true;
      let mismaVentana = resource.data.fecha == request.resource.data.fecha
        && resource.data.hora == request.resource.data.hora
        && resource.data.slots == request.resource.data.slots;
      return (!antes && !despues)
        || (antes && despues && mismaVentana)
        || esRecepcion()
        || (dueno(resource.data.clienteUid) && antes && !despues && request.resource.data.estado == "cancelada");
    }
    function pagoCuadra() {
      let delta = request.resource.data.totalPagadoCentavos - resource.data.totalPagadoCentavos;
      let pagoId = request.resource.data.ultimoPagoId;
      return (delta == 0 && request.resource.data.ultimoPagoId == resource.data.ultimoPagoId)
        || (delta > 0
          && !exists(/databases/$(database)/documents/pagos/$(pagoId))
          && getAfter(/databases/$(database)/documents/pagos/$(pagoId)).data.montoCentavos == delta
          && getAfter(/databases/$(database)/documents/pagos/$(pagoId)).data.anulado == false
          && getAfter(/databases/$(database)/documents/pagos/$(pagoId)).data.ordenId == request.resource.data.id)
        || (delta < 0
          && get(/databases/$(database)/documents/pagos/$(pagoId)).data.anulado == false
          && getAfter(/databases/$(database)/documents/pagos/$(pagoId)).data.anulado == true
          && get(/databases/$(database)/documents/pagos/$(pagoId)).data.montoCentavos + delta == 0
          && get(/databases/$(database)/documents/pagos/$(pagoId)).data.ordenId == request.resource.data.id);
    }
    function ecuacionOrden() {
      return request.resource.data.totalCentavos == request.resource.data.subtotalServiciosCentavos + request.resource.data.adicionalesCentavos - request.resource.data.descuentoCentavos
        && request.resource.data.saldoCentavos == request.resource.data.totalCentavos - request.resource.data.totalPagadoCentavos
        && request.resource.data.descuentoCentavos >= 0
        && request.resource.data.totalCentavos >= 0
        && request.resource.data.saldoCentavos >= 0
        && request.resource.data.totalPagadoCentavos >= 0;
    }
    function dineroIgual() {
      return request.resource.data.totalCentavos == resource.data.totalCentavos
        && request.resource.data.totalPagadoCentavos == resource.data.totalPagadoCentavos
        && request.resource.data.saldoCentavos == resource.data.saldoCentavos
        && request.resource.data.descuentoCentavos == resource.data.descuentoCentavos
        && request.resource.data.adicionales == resource.data.adicionales
        && request.resource.data.servicios == resource.data.servicios
        && request.resource.data.subtotalServiciosCentavos == resource.data.subtotalServiciosCentavos
        && request.resource.data.adicionalesCentavos == resource.data.adicionalesCentavos;
    }
    function identidadOrden() {
      return request.resource.data.clienteUid == resource.data.clienteUid
        && request.resource.data.numero == resource.data.numero
        && request.resource.data.vehiculoId == resource.data.vehiculoId
        && request.resource.data.servicios == resource.data.servicios;
    }
    function transicionOperador() {
      return (resource.data.estado == "en_proceso" && request.resource.data.estado == "en_revision_final")
        || (resource.data.estado == "en_revision_final" && request.resource.data.estado in ["listo_para_entregar", "en_proceso"]);
    }
    function puedeEntregar() {
      return resource.data.estado == "listo_para_entregar"
        && request.resource.data.estado == "entregado"
        && (resource.data.estadoPago in ["pagado", "sin_cargo"] || (esAdmin() && resource.data.entregaSinPagoAutorizada == true));
    }
    function transicionRecepcion() {
      return transicionOperador()
        || puedeEntregar()
        || (resource.data.estado == "recibida" && request.resource.data.estado in ["en_inspeccion", "cancelada"])
        || (resource.data.estado == "en_inspeccion" && request.resource.data.estado in ["en_proceso", "cancelada"])
        || (resource.data.estado == "en_proceso" && request.resource.data.estado == "cancelada")
        || (resource.data.estado == "en_revision_final" && request.resource.data.estado == "cancelada")
        || (resource.data.estado == "listo_para_entregar" && request.resource.data.estado == "en_revision_final");
    }

    match /config/{id} {
      allow read: if true;
      allow create, update: if esAdmin()
        && request.resource.data.whatsappApiActiva == false
        && request.resource.data.pagosEnLineaActivos == false
        && request.resource.data.moneda == "GTQ"
        && request.resource.data.zonaHoraria == "America/Guatemala"
        && request.resource.data.intervaloMinutos == 30
        && request.resource.data.capacidadSimultanea is int
        && request.resource.data.capacidadSimultanea >= 1
        && request.resource.data.capacidadSimultanea <= 8;
      allow delete: if false;
    }

    match /sistema/{id} {
      allow get: if firmado() && resource != null && (esAdmin() || request.auth.token.email == resource.data.email);
      allow update: if id == "arranque"
        && resource.data.consumido == false
        && request.resource.data.consumido == true
        && request.auth.token.email == resource.data.email
        && request.resource.data.adminUid == request.auth.uid
        && getAfter(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data.role == "administrador";
      allow list, create, delete: if false;
    }

    match /usuarios/{uid} {
      allow get: if dueno(uid) || esPersonal();
      allow list: if esRecepcion() || esCaja();
      allow create: if (dueno(uid)
          && request.resource.data.role == "cliente"
          && request.resource.data.email == request.auth.token.email
          && request.resource.data.activo == true
          && request.resource.data.serviciosEntregados == 0)
        || (esAdmin() && request.resource.data.role in ["administrador", "recepcion", "operador", "caja", "cliente"]);
      allow update: if (esAdmin() && request.resource.data.role in ["administrador", "recepcion", "operador", "caja", "cliente"])
        || (dueno(uid)
          && resource.data.role == "cliente"
          && request.resource.data.role == "administrador"
          && exists(/databases/$(database)/documents/sistema/arranque)
          && get(/databases/$(database)/documents/sistema/arranque).data.consumido == false
          && get(/databases/$(database)/documents/sistema/arranque).data.email == request.auth.token.email
          && getAfter(/databases/$(database)/documents/sistema/arranque).data.consumido == true)
        || (dueno(uid)
          && request.resource.data.role == resource.data.role
          && request.resource.data.email == resource.data.email
          && request.resource.data.activo == resource.data.activo
          && request.resource.data.serviciosEntregados == resource.data.serviciosEntregados)
        || (esRecepcion()
          && request.resource.data.role == resource.data.role
          && request.resource.data.email == resource.data.email
          && request.resource.data.serviciosEntregados == resource.data.serviciosEntregados + 1
          && request.resource.data.ultimaOrdenEntregada is string
          && get(/databases/$(database)/documents/ordenes/$(request.resource.data.ultimaOrdenEntregada)).data.estado != "entregado"
          && getAfter(/databases/$(database)/documents/ordenes/$(request.resource.data.ultimaOrdenEntregada)).data.estado == "entregado"
          && getAfter(/databases/$(database)/documents/ordenes/$(request.resource.data.ultimaOrdenEntregada)).data.clienteUid == uid);
      allow delete: if false;
    }

    match /servicios/{id} {
      allow get: if resource == null || resource.data.activo == true || esPersonal();
      allow list: if resource.data.activo == true || esPersonal();
      allow create, update: if esAdmin();
      allow delete: if false;
    }

    match /tarifas/{id} {
      allow read: if firmado();
      allow create, update: if esAdmin();
      allow delete: if false;
    }

    match /promociones/{id} {
      allow get: if resource == null || resource.data.activo == true || esPersonal();
      allow list: if resource.data.activo == true || esPersonal();
      allow create, update: if esAdmin();
      allow delete: if false;
    }

    match /cupones/{id} {
      allow get: if firmado();
      allow list: if esAdmin();
      allow create, update: if esAdmin();
      allow delete: if false;
    }

    match /vehiculos/{id} {
      allow get: if firmado() && (resource == null || resource.data.ownerUid == request.auth.uid || esPersonal());
      allow list: if esPersonal() || (firmado() && resource.data.ownerUid == request.auth.uid);
      allow create: if firmado()
        && request.resource.data.ownerUid == request.auth.uid
        && request.resource.data.activo == true
        && request.resource.data.marca is string
        && request.resource.data.marca.size() > 0
        && request.resource.data.marca.size() <= 40;
      allow update: if (firmado()
          && resource.data.ownerUid == request.auth.uid
          && request.resource.data.ownerUid == resource.data.ownerUid)
        || (esRecepcion() && request.resource.data.marca is string);
      allow delete: if false;
    }

    match /placas/{id} {
      allow get: if firmado();
      allow create: if firmado()
        && request.resource.data.liberada == false
        && (request.resource.data.ownerUid == request.auth.uid || esRecepcion());
      allow update: if (resource.data.liberada == true && request.resource.data.liberada == false && (request.resource.data.ownerUid == request.auth.uid || esRecepcion()))
        || (request.resource.data.liberada == true && (resource.data.ownerUid == request.auth.uid || esRecepcion()))
        || (request.resource.data.vehiculoId == resource.data.vehiculoId && (resource.data.ownerUid == request.auth.uid || esRecepcion()));
      allow delete: if false;
    }

    match /bloqueos/{id} {
      allow get: if firmado() && (resource == null || esPersonal() || resource.data.clienteUid == request.auth.uid);
      allow create, update: if (esRecepcion() || (firmado() && request.resource.data.clienteUid == request.auth.uid))
        && request.resource.data.reservaId is string
        && getAfter(/databases/$(database)/documents/reservas/$(request.resource.data.reservaId)).data.clienteUid == request.resource.data.clienteUid;
      allow delete: if false;
    }

    match /agenda/{fecha} {
      allow read: if true;
      allow create: if esRecepcion() && agendaValida(fecha);
      allow update: if agendaValida(fecha)
        && (esRecepcion() || get(/databases/$(database)/documents/reservas/$(request.resource.data.lockReservaId)).data.clienteUid == request.auth.uid);
      allow delete: if false;
    }

    match /reservas/{reservaId} {
      allow get: if firmado() && (resource.data.clienteUid == request.auth.uid || esPersonal());
      allow list: if esPersonal() || (firmado() && resource.data.clienteUid == request.auth.uid);
      allow create: if firmado()
        && request.resource.data.id == reservaId
        && request.resource.data.clienteUid == request.auth.uid
        && request.resource.data.estado == "pendiente_aprobacion"
        && request.resource.data.ocupaCupo == false
        && request.resource.data.ordenId == null
        && request.resource.data.origen == "solicitud_cliente"
        && duracionOk()
        && bloqueoCoherente(reservaId)
        && lineasOk(get(/databases/$(database)/documents/vehiculos/$(request.resource.data.vehiculoId)).data.tipo)
        && get(/databases/$(database)/documents/vehiculos/$(request.resource.data.vehiculoId)).data.ownerUid == request.auth.uid
        || (esRecepcion()
          && request.resource.data.id == reservaId
          && request.resource.data.origen == "ingreso_directo"
          && request.resource.data.estado == "aprobada"
          && request.resource.data.ocupaCupo == true
          && request.resource.data.porConfirmar == false
          && duracionOk()
          && lineasOk(get(/databases/$(database)/documents/vehiculos/$(request.resource.data.vehiculoId)).data.tipo));
      allow update: if identidadReserva(reservaId) && (
        (dueno(resource.data.clienteUid)
          && request.resource.data.estado == "cancelada"
          && request.resource.data.ocupaCupo == false
          && resource.data.estado in ["pendiente_aprobacion", "aprobada"]
          && request.resource.data.servicios == resource.data.servicios
          && request.resource.data.totalCentavos == resource.data.totalCentavos
          && agendasOk())
        || (esRecepcion() && agendasOk() && (
          resource.data.estado == "pendiente_aprobacion"
          || request.resource.data.servicios == resource.data.servicios
        ))
      );
      allow delete: if false;
    }

    function identidadReserva(reservaId) {
      return request.resource.data.id == reservaId
        && request.resource.data.clienteUid == resource.data.clienteUid
        && request.resource.data.vehiculoId == resource.data.vehiculoId
        && request.resource.data.origen == resource.data.origen;
    }

    match /ordenes/{ordenId} {
      allow get: if firmado() && (resource.data.clienteUid == request.auth.uid || esPersonal());
      allow list: if esPersonal() || (firmado() && resource.data.clienteUid == request.auth.uid);
      allow create: if esRecepcion()
        && request.resource.data.id == ordenId
        && request.resource.data.estado == "recibida"
        && request.resource.data.totalPagadoCentavos == 0
        && request.resource.data.saldoCentavos == request.resource.data.totalCentavos
        && request.resource.data.numero == get(/databases/$(database)/documents/contadores/ordenes).data.ultimo + 1
        && getAfter(/databases/$(database)/documents/contadores/ordenes).data.ultimo == request.resource.data.numero
        && ecuacionOrden()
        && request.resource.data.clienteUid is string
        && request.resource.data.vehiculoId is string;
      allow update: if identidadOrden() && ecuacionOrden() && (
        (esOperador() && transicionOperador() && dineroIgual())
        || (esRecepcion() && transicionRecepcion() && dineroIgual())
        || (esRecepcion() && request.resource.data.estado == resource.data.estado && resource.data.estado in ["recibida", "en_inspeccion"] && dineroIgual())
        || (esRecepcion() && request.resource.data.descuentoCentavos == resource.data.descuentoCentavos && request.resource.data.totalPagadoCentavos == resource.data.totalPagadoCentavos && resource.data.estado in ["recibida", "en_inspeccion", "en_proceso", "en_revision_final", "listo_para_entregar"])
        || (esCaja() && request.resource.data.estado == resource.data.estado && pagoCuadra())
        || (esAdmin() && request.resource.data.entregaSinPagoAutorizada == true && request.resource.data.estado == resource.data.estado && request.resource.data.totalPagadoCentavos == resource.data.totalPagadoCentavos)
      );
      allow delete: if false;
    }

    match /contadores/{id} {
      allow read: if esRecepcion();
      allow create: if esAdmin();
      allow update: if esRecepcion() && request.resource.data.ultimo == resource.data.ultimo + 1;
      allow delete: if false;
    }

    match /espacios/{id} {
      allow read: if esPersonal();
      allow create: if esAdmin();
      allow update: if esPersonal() && request.resource.data.numero == resource.data.numero;
      allow delete: if false;
    }

    match /pagos/{id} {
      allow get: if esCaja() || (firmado() && resource.data.clienteUid == request.auth.uid);
      allow list: if esCaja() || (firmado() && resource.data.clienteUid == request.auth.uid);
      allow create: if esCaja()
        && request.resource.data.id == id
        && request.resource.data.idempotencyKey == id
        && request.resource.data.anulado == false
        && request.resource.data.montoCentavos is int
        && request.resource.data.montoCentavos > 0
        && request.resource.data.registradoPor == request.auth.uid
        && get(/databases/$(database)/documents/ordenes/$(request.resource.data.ordenId)).data.estado != "cancelada"
        && get(/databases/$(database)/documents/ordenes/$(request.resource.data.ordenId)).data.saldoCentavos >= request.resource.data.montoCentavos
        && getAfter(/databases/$(database)/documents/ordenes/$(request.resource.data.ordenId)).data.totalPagadoCentavos == get(/databases/$(database)/documents/ordenes/$(request.resource.data.ordenId)).data.totalPagadoCentavos + request.resource.data.montoCentavos
        && getAfter(/databases/$(database)/documents/ordenes/$(request.resource.data.ordenId)).data.totalCentavos == get(/databases/$(database)/documents/ordenes/$(request.resource.data.ordenId)).data.totalCentavos
        && getAfter(/databases/$(database)/documents/caja/actual).data.estado == "abierta";
      allow update: if esAdmin()
        && resource.data.anulado == false
        && request.resource.data.anulado == true
        && request.resource.data.montoCentavos == resource.data.montoCentavos
        && request.resource.data.ordenId == resource.data.ordenId
        && request.resource.data.clienteUid == resource.data.clienteUid;
      allow delete: if false;
    }

    match /caja/{id} {
      allow read: if esCaja();
      allow create, update: if esCaja();
      allow delete: if false;
    }

    match /caja_movimientos/{id} {
      allow read: if esCaja();
      allow create: if esCaja() && request.resource.data.montoCentavos is int && request.resource.data.montoCentavos > 0 && request.resource.data.responsableUid == request.auth.uid;
      allow update, delete: if false;
    }

    match /caja_historial/{id} {
      allow read: if esCaja();
      allow create: if esCaja();
      allow update, delete: if false;
    }

    match /metricas_diarias/{id} {
      allow read: if esCaja() || esAdmin();
      allow create, update: if esCaja() || esRecepcion();
      allow delete: if false;
    }

    match /metricas_mensuales/{id} {
      allow read: if esCaja() || esAdmin();
      allow create, update: if esCaja() || esRecepcion();
      allow delete: if false;
    }

    match /metricas_servicios/{id} {
      allow read: if esAdmin() || esCaja() || esRecepcion();
      allow create, update: if esRecepcion();
      allow delete: if false;
    }

    match /evaluaciones/{id} {
      allow get: if !exists(/databases/$(database)/documents/evaluaciones/$(id)) || esPersonal() || (firmado() && resource.data.clienteUid == request.auth.uid);
      allow list: if esPersonal() || (firmado() && resource.data.clienteUid == request.auth.uid);
      allow create: if firmado()
        && id == request.resource.data.ordenId
        && request.resource.data.clienteUid == request.auth.uid
        && get(/databases/$(database)/documents/ordenes/$(id)).data.clienteUid == request.auth.uid
        && get(/databases/$(database)/documents/ordenes/$(id)).data.estado == "entregado"
        && request.resource.data.calificacionAtencion is int
        && request.resource.data.calificacionAtencion >= 1
        && request.resource.data.calificacionAtencion <= 5
        && request.resource.data.calificacionServicio is int
        && request.resource.data.calificacionServicio >= 1
        && request.resource.data.calificacionServicio <= 5
        && request.resource.data.comentario.size() <= 1000;
      allow update, delete: if false;
    }

    match /cotizaciones/{id} {
      allow get: if firmado() && (resource.data.clienteUid == request.auth.uid || esPersonal());
      allow list: if esPersonal() || (firmado() && resource.data.clienteUid == request.auth.uid);
      allow create: if firmado() && request.resource.data.clienteUid == request.auth.uid && request.resource.data.estado == "pendiente";
      allow update: if esRecepcion() && resource.data.estado == "pendiente" && request.resource.data.clienteUid == resource.data.clienteUid;
      allow delete: if false;
    }

    match /notificaciones/{id} {
      allow get: if firmado() && (resource.data.destinatarioUid == request.auth.uid || (resource.data.destinatarioUid == "personal" && esPersonal()));
      allow list: if firmado() && (resource.data.destinatarioUid == request.auth.uid || (resource.data.destinatarioUid == "personal" && esPersonal()));
      allow create: if firmado()
        && request.resource.data.enviadaPorWhatsapp == false
        && request.resource.data.canal == "interno"
        && (esPersonal() || request.resource.data.destinatarioUid == request.auth.uid || request.resource.data.destinatarioUid == "personal");
      allow update: if firmado()
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(["leida"])
        && request.resource.data.leida == true
        && (resource.data.destinatarioUid == request.auth.uid || (resource.data.destinatarioUid == "personal" && esPersonal()));
      allow delete: if false;
    }

    match /gastos/{id} {
      allow read: if esCaja();
      allow create: if esCaja()
        && request.resource.data.montoCentavos is int
        && request.resource.data.montoCentavos > 0
        && request.resource.data.registradoPor == request.auth.uid
        && request.resource.data.anulado == false
        && request.resource.data.descripcion.size() > 0
        && request.resource.data.descripcion.size() <= 200;
      allow update: if esAdmin()
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(["anulado", "motivoAnulacion", "anuladoPor"])
        && request.resource.data.anulado == true
        && resource.data.anulado == false;
      allow delete: if false;
    }

    match /inventario/{id} {
      allow read: if esPersonal();
      allow create, update: if esAdmin()
        && request.resource.data.existencia is int
        && request.resource.data.existencia >= 0
        && request.resource.data.nombre.size() > 0
        && request.resource.data.nombre.size() <= 80;
      allow delete: if false;
    }

    match /canjes/{id} {
      allow read: if esAdmin() || esRecepcion() || (firmado() && resource.data.clienteUid == request.auth.uid);
      allow create: if (esAdmin() || esRecepcion())
        && request.resource.data.clienteUid is string
        && request.resource.data.entregadoPor == request.auth.uid
        && request.resource.data.visitas is int
        && request.resource.data.visitas >= request.resource.data.umbral
        && get(/databases/$(database)/documents/usuarios/$(request.resource.data.clienteUid)).data.serviciosEntregados >= request.resource.data.umbral;
      allow update, delete: if false;
    }

    match /eventos/{id} {
      allow read: if esPersonal() || (firmado() && resource.data.clienteUid == request.auth.uid);
      allow create: if firmado() && request.resource.data.resumen.size() <= 300 && (esPersonal() || request.resource.data.clienteUid == request.auth.uid);
      allow update, delete: if false;
    }

    match /auditoria/{id} {
      allow read: if esAdmin();
      allow create: if esPersonal() && request.resource.data.uid == request.auth.uid && request.resource.data.resumen.size() <= 400;
      allow update, delete: if false;
    }

    match /evidencias/{id} {
      allow read: if esPersonal() || (firmado() && resource.data.clienteUid == request.auth.uid);
      allow create: if esOperador()
        && request.resource.data.subidaPor == request.auth.uid
        && request.resource.data.tipo in ["antes", "durante", "despues", "inspeccion"]
        && request.resource.data.ruta is string
        && get(/databases/$(database)/documents/ordenes/$(request.resource.data.ordenId)).data.estado in ["recibida", "en_inspeccion", "en_proceso", "en_revision_final", "listo_para_entregar"];
      allow update, delete: if false;
    }
  }
}
`;

writeFileSync(new URL("../firestore.rules", import.meta.url), reglas);
console.log("firestore.rules actualizado", CLAVES_CUPO.length, "franjas");

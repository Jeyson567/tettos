# Seguridad y respaldos

## Qué está protegido

Las reglas de Firestore niegan por defecto. Un anónimo no lee vehículos. Un cliente solo lee y crea lo suyo, y solo puede nacer con el rol cliente. No aprueba reservas, no escribe pagos y no cambia el precio de una orden ya guardada. Operador no lista clientes. Caja no entrega el vehículo. La entrega con saldo exige la autorización de un administrador y que el administrador haga la entrega.

Los pagos no se borran. Una anulación los marca y no reabre un cierre anterior. La capacidad de una franja no puede superar la configuración cuando la agenda se escribe junto con la reserva.

Storage: las fotos de vehículos las escribe el dueño o el personal, hasta 5 MB. La evidencia de una orden la escribe el personal mientras la orden sigue abierta. El cliente lee la evidencia de su orden.

## Límites conocidos

- La clave web de `public/js/firebase-config.js` está transcrita y no fue verificada contra Google. Confírmela antes de publicar.
- Un usuario que ya inició sesión y conoce una placa puede leer el documento de esa placa. No puede listar todas.
- Recepción o administración pueden escribir el cupo de una reserva sin actualizar la agenda, porque Firestore no permite que ambos documentos se comprueben mutuamente con `getAfter` sin agotar el límite de evaluación. La aplicación escribe los dos. La agenda rechaza un mapa incoherente cuando sí se escribe.
- No hay App Check. Cualquiera con la clave web puede intentar llamar a Firebase; las reglas son el control.
- WhatsApp Business API y los pagos en línea están forzados a falso.

## Respaldo

Exporte Firestore desde la consola del proyecto `tettos-carwash` antes de un despliegue. Guarde también el ciclo de Storage. Restaure en un proyecto de ensayo y revise una orden, un pago y un cierre. No lance pruebas que borren datos contra producción. El emulador `demo-tettos` es el lugar de las pruebas de reglas.

## Si hay que recuperar la operación del día

1. No abra una segunda caja si la primera sigue abierta.
2. Revise órdenes en «listo para entregar» y espacios en «pendiente de liberación».
3. Compare el efectivo contado con el esperado antes de cerrar.
4. Si un pago no aparece, no lo registre de nuevo hasta mirar el saldo. Si el saldo ya bajó, el pago existe.

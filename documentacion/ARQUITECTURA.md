# Arquitectura de TETTO'S Car Wash 2.0

El sistema son dos sitios en HTML, CSS y JavaScript, con Firebase. El portal del cliente usa páginas en la raíz. El panel del personal usa páginas en `admin/`. `setup.html` solo comprueba y, con un administrador ya autorizado, guarda la configuración. No hay framework ni compilador. El diseño está en `css/styles.css`, `css/components.css` y `css/responsive.css`. Firebase se importa desde el CDN de Google.

La lógica de negocio vive en `js/domain.js` y no depende del navegador ni de Firebase. `js/operaciones.js` arma las lecturas y escrituras de cada caso. `js/transaccion.js` las ejecuta dentro de una transacción de Firestore. Las reglas de `firestore.rules` vuelven a comprobar rol, cupo, dinero y aislamiento. Si el navegador miente, la regla rechaza.

Cloud Functions no están desplegadas y no hay botones que las llamen. El plan activo puede ser Spark. Las operaciones críticas no esperan a una función en la nube: viajan en la transacción y las valida la regla.

## Carpetas

- `public/`: sitio. `index.html`, `css/app.css`, `js/app.js` y el dominio.
- `assets/`: copias optimizadas. Los originales siguen en `01_Recursos_Visuales/` y no se modifican.
- `scripts/generar-reglas.js`: genera `firestore.rules`. No edite el archivo generado a mano.
- `scripts/servidor.mjs`: vista previa en el puerto 5173. Habla con Firebase real, salvo que la dirección lleve `?emulador=1`.
- `scripts/sembrar.mjs`: llena solo el emulador de prueba.
- `scripts/generar-manual.mjs`: escribe el PDF y es la fuente editable del manual.
- `tests/`: dominio en memoria y reglas contra el emulador.
- `02_Referencias_Tecnicas/`: captura confidencial. Está en `.gitignore`.

## Colecciones

`config/negocio`, `sistema/arranque`, `usuarios`, `servicios`, `tarifas/vigentes`, `promociones`, `cupones`, `vehiculos`, `placas`, `bloqueos`, `agenda`, `reservas`, `ordenes`, `contadores/ordenes`, `espacios`, `pagos`, `caja/actual`, `caja_movimientos`, `caja_historial`, `metricas_diarias`, `metricas_mensuales`, `metricas_servicios`, `evaluaciones`, `cotizaciones`, `notificaciones`, `eventos`, `auditoria`, `evidencias`.

Cada documento de negocio lleva `establecimientoId` con el valor `tettos-poptun` para un futuro segundo local. Hoy no se filtra por ese campo: el sistema es el de TETTO'S.

## Cupo y espacios

La agenda del día guarda un mapa de franjas de 30 minutos, de 06:00 a 20:00, que es el rango que las reglas saben validar. El horario de atención inicial es 08:00 a 18:00. Una solicitud no incrementa el mapa. La aprobación sí, y vuelve a revisar que ninguna franja pase de la capacidad. La entrega, la cancelación, la inasistencia y la reprogramación devuelven o mueven esas franjas.

Los espacios `1` a `4` son la bahía física. Se ocupan al recibir el vehículo y quedan en limpieza después de entregarlo.

## Dinero

Los montos van en centavos enteros. La orden guarda el precio de cada línea en el momento de crearla. El pago exige caja abierta, no pasa del saldo y usa el identificador del pago como llave de idempotencia.

## Roles

El rol está en `usuarios/{uid}.role`. La creación propia solo permite `cliente`. El personal lo crea un administrador. Las reglas distinguen administrador, recepción, operador y caja.

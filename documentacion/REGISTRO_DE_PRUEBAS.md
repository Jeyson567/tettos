# Registro de pruebas — 9 de diciembre de 2026

Solo se anota lo que se ejecutó. Una prueba no está aprobada si no corrió.

## Dominio en memoria

Comando: `node --test tests/domain.test.js`.

Resultado: 20 pruebas aprobadas, 0 fallidas, el 9 de diciembre de 2026, después de corregir la liberación de bahía.

Cubren: la solicitud no ocupa cupo; horario y fechas; cuatro aprobaciones y el rechazo de la quinta; dos aprobaciones concurrentes; doble clic de aprobación; un cliente que no aprueba ni cobra; el precio de la orden no sigue al catálogo; recepción, inspección, pago parcial, entrega y liberación; el quinto espacio físico; ingreso sin reserva y correlativo; caja, anulación y diferencia; descuento y cortesía; placas; operador que no entrega ni cobra; reprogramación; inasistencia; precio «desde»; Fresh P/G y moto; administrador que libera limpieza sin motivo y no salta desde ocupado sin motivo; disponibilidad, cliente frecuente y recordatorio.

## Reglas de Firestore

Comando: `firebase emulators:exec --project demo-tettos --only firestore "node --test tests/reglas.test.js"`, con Java 21.

Primera ejecución: falló. Un cliente no podía leer un bloqueo inexistente (error de valor nulo) y la validación de las 28 franjas, cruzada con `getAfter` entre reserva y agenda, superaba las 1000 expresiones.

Corrección: lectura de documentos ausentes, y la agenda valida solo las franjas de la reserva, sin que la reserva vuelva a leer la agenda. Quedó una limitación: un miembro del personal podría cambiar el cupo de la reserva sin escribir la agenda. La aplicación siempre escribe las dos. La agenda sí rechaza un mapa que no coincida con la reserva cuando ambas se escriben.

Segunda ejecución, antes del ajuste de evaluaciones: 1 prueba aprobada, 0 fallidas. El flujo fue anónimo bloqueado, cliente sin ver el vehículo ajeno, cliente sin volverse administrador, cliente sin crear un pago, solicitud real, cliente sin aprobar, administrador aprueba, recibe, no cobra sin caja, no cobra de más, cobra el total, recorre los estados y entrega. El espacio 1 quedó en pendiente de liberación.

Después se permitió leer una evaluación que todavía no existe, porque la pantalla de evaluar fallaba en el navegador. La prueba se volvió a correr con ese archivo de reglas.

Tercera ejecución, 9 de diciembre de 2026, proyecto `demo-tettos`, Java 21: 1 prueba aprobada, 0 fallidas, duración 5.3 s. Incluye la lectura de `evaluaciones/{ordenId}` cuando el documento no existe (`exists == false`) y el mismo flujo de anónimo, vehículo ajeno, escalada de rol, pago falso, solicitud, aprobación, recepción, caja, cobro de más, cobro total, estados y entrega. Los `PERMISSION_DENIED` del registro son los rechazos esperados de esa prueba, no fallos del resultado.

## Navegador, emulador tettos-carwash, 9 de diciembre de 2026

Se sembró el emulador y se usó `http://127.0.0.1:5173`.

1. El inicio mostró horario 08:00–18:00, capacidad 4, dirección, WhatsApp real y los precios publicados. Las imágenes del catálogo cargaron.
2. El cliente de práctica entró, vio su Toyota Corolla y solicitó Servicio 2.0 para el 9 de diciembre a las 11:00. Quedó «Pendiente de aprobación», total Q100.00. El aviso interno dijo que aún no era una reserva confirmada.
3. El administrador vio 1 solicitud, 4 espacios libres y Q0.00 de ingresos.
4. Aprobó. El estado pasó a reserva aprobada.
5. Recibió el vehículo. Se creó OT-000001, saldo Q100.00, pago pendiente.
6. Guardó la inspección con un rayón previo, sin golpes y un cargador.
7. Pasó a inspección, proceso, revisión final y listo para entregar.
8. Cobró Q40.00 en efectivo con la caja abierta en Q200.00. El saldo quedó en Q60.00, pago parcial.
9. Un cobro de Q100.00 fue rechazado con «El monto es mayor que el saldo pendiente». El saldo siguió en Q60.00.
10. Cobró los Q60.00 restantes. Saldo Q0.00, pagado.
11. Entregó con confirmación. El espacio 1 quedó pendiente de liberación y los otros tres disponibles.
12. Pasó el espacio a limpieza y, tras corregir que el administrador pedía motivo también en esa salida normal, lo liberó. Los cuatro quedaron disponibles.
13. El tablero mostró Q100.00 de ingresos del día y del mes, promedio Q100.00 y «Servicio 2.0: 1».
14. El cliente vio OT-000001 en su historial y envió una evaluación de 5 y 5. La pantalla quedó en «Esta orden ya fue evaluada».
15. En un viewport de 390×844 la barra inferior y el inicio se leyeron completos. Captura: `documentacion/capturas/inicio-movil.png`.

## No ejecutado, y por qué

- Subida de una fotografía real en el navegador. Storage está emulado y las reglas existen; no se eligió un archivo durante la sesión.
- Despliegue a `tettos-carwash`. La cuenta de Firebase abierta no es dueña de ese proyecto.
- Verificación de la clave web contra Google. Una consulta externa de la clave fue bloqueada y no debe repetirse sin autorización.
- Prueba de reglas de Storage en el emulador.
- Restablecimiento de contraseña por correo.
- WhatsApp Business API, pagos en línea, App Check y Cloud Functions. No están conectados; no se simularon.

## Errores encontrados y corregidos en esta continuación

- Después de entrar, la pantalla se quedaba en el formulario aunque la sesión ya existía. Ahora redirige al inicio o al tablero.
- Los horarios ya pasados decían «lleno». Ahora dicen «pasada».
- El administrador no podía liberar un espacio que ya estaba en limpieza sin escribir un motivo, porque esa salida normal se trataba como un salto forzado. Corregido y cubierto por una prueba de dominio.
- Evaluar fallaba si todavía no había evaluación, por una regla que leía un documento ausente. La regla y la pantalla quedaron tolerantes a esa ausencia.
- El refresco de espacios podía volver a dibujar esa vista después de cambiar de pantalla. El temporizador ahora comprueba la ruta.

## Conexión real, sin emulador, 9 de diciembre de 2026 por la tarde

La aplicación dejó de entrar al emulador por estar en localhost. Solo entra si la dirección lleva `?emulador=1`. La configuración web se reemplazó por la de la app «tettos» del proyecto `tettos-carwash`, leída con Firebase CLI. La foto tenía el número de proyecto y la clave mal transcritos.

Comprobaciones de solo lectura, sin crear usuarios ni documentos:

- La cuenta de Firebase de este equipo sí ve el proyecto `tettos-carwash`.
- Auth acepta la clave: un token falso responde `INVALID_ID_TOKEN`, no «clave inválida».
- `config/negocio` no existe (404). El listado anónimo de `usuarios` responde 403.
- https://tettos-carwash.web.app y https://tettos-carwash.firebaseapp.com responden 404. El sitio de Hosting existe, pero no hay versión publicada. No se publicó nada.
- En http://127.0.0.1:5173, sin emulador y sin Java: inicio con horario 08:00–18:00, capacidad 4, dirección, WhatsApp real y el aviso de que la configuración aún no está en el servidor. No apareció «Modo de prueba». El catálogo dice que aún no está cargado. Entrar no muestra cuentas de práctica. Un correo inexistente recibió «Correo o contraseña incorrectos» y siguió en la pantalla de acceso. Reservar redirige a Entrar. El panel sin sesión dice «Esta área es del personal del local».

`node --test tests/domain.test.js` después del cambio del contador inicial: 20 aprobadas, 0 fallidas.

No se repitió en el navegador el cobro, la aprobación ni la entrega contra el proyecto real, porque eso crearía clientes, reservas y pagos de verdad en una base vacía. Esas reglas siguen cubiertas por las 20 pruebas de dominio y por la prueba de reglas de la mañana. No se volvió a lanzar el emulador en esta revisión.

## Rutas para GitHub Pages, 9 de diciembre de 2026 por la tarde

Las rutas de CSS, JavaScript e imágenes dejaron de empezar por `/`, porque en `https://jeyson567.github.io/tettos/` eso busca los archivos en la raíz del usuario y no dentro de `/tettos/`. En local, `http://127.0.0.1:5173/` cargó `css/app.css`, el logo (708 px de ancho) y el encabezado negro.

Se añadió `jeyson567.github.io` a los dominios autorizados de Authentication del proyecto `tettos-carwash`, sin quitar los que ya estaban.

https://jeyson567.github.io/tettos/ se abrió y mostró el README del repositorio, no la aplicación. El repositorio remoto todavía tiene las rutas absolutas y GitHub Pages publica la raíz del repositorio. La corrección está en commits locales. El envío a `main` se detuvo porque la ventana de acceso a GitHub fue cancelada. Por eso esa dirección todavía no sirve el `index.html` nuevo.

## Sitio publicado y código sin compilador, 9 de diciembre de 2026

Se quitó Tailwind. El sitio queda en HTML, CSS propio y JavaScript, con Firebase importado desde el CDN de Google. No hay paso de compilación.

`node --test tests/domain.test.js`: 20 aprobadas, 0 fallidas. Cubren solicitud sin cupo, horario, cuarta y quinta reserva, dos aprobaciones a la vez, doble clic, cliente que no cobra, precio histórico, pago parcial, entrega, espacios, caja, placa, roles, reprogramación, inasistencia y precio «desde».

Se publicó solo Hosting, sin borrar documentos. https://tettos-carwash.web.app abre el inicio: horario 08:00–18:00, capacidad 4, dirección, WhatsApp y el aviso de que la configuración aún no está guardada. El catálogo dice que no está cargado. Un correo inexistente recibió «Correo o contraseña incorrectos» y no creó cuenta. El panel sin sesión dice que es del personal. En una pantalla de 390×844 se ven el encabezado, los botones y la barra inferior.

No se crearon clientes, reservas ni pagos en el proyecto real. Esas operaciones no se volvieron a ejecutar en el navegador contra producción.

## Manual

`node scripts/generar-manual.mjs` escribió `documentacion/MANUAL_COMPLETO_TETTOS_CAR_WASH_2.0.pdf` el 9 de diciembre de 2026. Cabecera `%PDF-1.3`, 11 páginas, índice con las 24 secciones en las páginas 3 a 10 y la captura real del inicio en la última. La fuente editable es `scripts/generar-manual.mjs`.

## Reconstrucción en la raíz, 9 de diciembre de 2026 por la noche

`index.html`, `css/`, `js/` y `assets/` quedaron en la raíz del repositorio, que es la carpeta que GitHub Pages publica. Se eliminó la copia de `public/` y el flujo que publicaba esa carpeta. Hay un respaldo en `C:\Users\tubom\Downloads\TETTOS_RESPALDO_20261209`, fuera del repositorio.

`node --test tests/domain.test.js`: 21 aprobadas, 0 fallidas. La prueba nueva cubre gasto inválido, salida de inventario sin existencia, canje repetido y un enlace de reseña que no es https de Google.

En http://127.0.0.1:5173, conectado al proyecto real y sin emulador: respondieron 200 el HTML, los tres CSS, `js/app.js`, el logo y `assets/images/paquete-basico.jpg`. El inicio mostró el logo, Poptún, horario 08:00 a 18:00, capacidad 4, WhatsApp 47971559 y el aviso de que la configuración no está guardada. En 1920 px la barra inferior queda oculta y el menú superior visible. En 390 px ocurre lo contrario y no hay desplazamiento horizontal. Un correo inexistente recibió «Correo o contraseña incorrectos». El panel sin sesión dice que es del personal. Reservar sin sesión vuelve a Entrar. El lobby muestra la dirección para QR o NFC y no inventa el enlace de Google Maps. Recargar `#/entrar` vuelve a mostrar el formulario.

No se crearon clientes, reservas, pagos, gastos ni productos en producción. Las reglas nuevas de gastos, inventario y canjes están en el repositorio y no se publicaron. La dirección https://jeyson567.github.io/tettos/ sigue mostrando el README hasta que este cambio se envíe a `main`.

## Portal y panel en páginas separadas, 9 de diciembre de 2026 por la noche

Se reemplazó la aplicación de una sola página por páginas HTML independientes: diez del cliente, `setup.html` y dieciséis en `admin/`. Cada una carga su propio módulo. El respaldo previo quedó en `C:\Users\tubom\Downloads\TETTOS_RESPALDO_MULTIPAGINA_20261209`.

En http://127.0.0.1:5173, contra el proyecto real y sin crear datos:

- Las 27 páginas y los CSS, `js/sesion.js` y el logo respondieron 200.
- El inicio mostró horario 08:00–18:00, capacidad 4, dirección, WhatsApp y el aviso de configuración pendiente. El catálogo dice que no está cargado.
- `reservar.html` sin sesión abrió `login.html?siguiente=reservar.html`.
- `admin/dashboard.html` sin sesión volvió a `index.html`.
- Un listado anónimo de `usuarios` respondió `permission-denied`.
- `setup.html` conectó Authentication, Firestore y Storage, marcó `config/negocio` como pendiente y los documentos internos como protegidos. El formulario del establecimiento no se muestra sin administrador.
- Un correo inexistente recibió «Correo o contraseña incorrectos» y siguió en Entrar.

No se publicaron reglas ni se envió el cambio a GitHub. La dirección pública sigue sin este portal hasta ese envío.

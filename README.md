# TETTO'S Car Wash 2.0

Aplicación web del car wash en Poptún, Petén. El cliente y el personal la abren en el navegador. Los datos viven en Firebase Authentication, Firestore y Storage del proyecto `tettos-carwash`.

La dirección de uso es https://jeyson567.github.io/tettos/. No hace falta Java, ni el emulador, ni npm, ni una terminal para usarla. Firebase queda solo como Authentication, Firestore y Storage. El sitio no se publica en Firebase Hosting.

El portal del cliente y el panel de administración son páginas HTML separadas. `index.html` está en la raíz, que es lo que GitHub Pages publica. El panel vive en `admin/`. La configuración inicial está en `setup.html`. El diseño está en `css/`, la lógica en `js/` y las imágenes en `assets/`. No hay compilador. Firebase se importa desde el CDN de Google. Las reglas están en `firestore.rules` y `storage.rules`.

El procedimiento de publicación está en `documentacion/INSTALACION_Y_DESPLIEGUE.md`. El manual de uso es `documentacion/MANUAL_COMPLETO_TETTOS_CAR_WASH_2.0.pdf`.

## Confidencial

`02_Referencias_Tecnicas/Configuracion_Firebase_referencia.jpg` es la captura de la configuración web. No se publica en el sitio ni debe subirse a GitHub. No cambie el proyecto por otro.

## Pruebas de desarrollo

`npm test` no necesita emulador. `npm run test:reglas` sí, y solo lo usa quien desarrolla. El emulador no es parte del uso del negocio.

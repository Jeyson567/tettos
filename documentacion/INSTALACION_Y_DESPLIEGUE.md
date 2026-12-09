# Cómo se usa y cómo se publica

## Uso diario

El cliente y el personal abren el sitio en el navegador del teléfono, la tableta o la computadora. No instalan Java, no inician emuladores y no abren terminales.

La dirección de producción, cuando el sitio esté publicado en Firebase Hosting del proyecto `tettos-carwash`, es:

- https://tettos-carwash.web.app
- https://tettos-carwash.firebaseapp.com

Hasta que el dueño publique, esa dirección puede no existir. Esta cuenta de desarrollo no es dueña de `tettos-carwash`, así que desde aquí no se publica ni se escriben datos reales.

Auth, Firestore y Storage son los del proyecto `tettos-carwash`. La configuración de `public/js/firebase-config.js` se tomó el 9 de diciembre de 2026 de la app web llamada «tettos» en ese proyecto. La transcripción de la foto no coincidía y se reemplazó. La clave web no es una contraseña de administrador: las reglas de Firestore y Storage deciden quién lee y quién escribe.

## Publicar, una sola vez

Lo hace la persona que entra a Firebase con la cuenta propietaria de `tettos-carwash`. No use otro proyecto.

1. En la consola del proyecto, compare la clave web con `public/js/firebase-config.js`. Si no coincide, copie la de la consola. No invente una clave.
2. Exporte Firestore y Storage antes de cambiar reglas, por si ya hay datos.
3. En esta carpeta, con Firebase CLI ya iniciado en esa cuenta:

```powershell
firebase deploy --only hosting,firestore:rules,storage --project tettos-carwash
```

4. En Firestore cree el documento `sistema/arranque` con el correo del administrador y `consumido: false`.
5. Esa persona abre el sitio, crea su cuenta de cliente y activa el administrador una sola vez, cuando la pantalla se lo ofrezca.
6. Entra a Más, guarda la configuración y, si el catálogo está vacío, usa «Cargar catálogo publicado». Guardar la configuración crea los cuatro espacios y el contador de órdenes. Cargar el catálogo crea los servicios y la tarifa. No hace falta un script.

A partir de ahí el enlace del sitio es el acceso del negocio. Cloud Functions, App Check, WhatsApp Business API y pagos en línea no forman parte de este lanzamiento.

## Vista previa en esta computadora

`npm run dev` abre http://127.0.0.1:5173 y también habla con `tettos-carwash`. Sirve para mirar la interfaz antes de publicar. Cualquier registro o reserva que haga ahí se guarda en el proyecto real. No lo use para ensayos.

## Solo para pruebas automáticas

Java y el emulador no los usa el cliente ni el administrador. Sirven para `npm test` y `npm run test:reglas`.

Para ensayar el flujo sin tocar el negocio, en una terminal de desarrollo:

```powershell
$env:JAVA_HOME = (Resolve-Path .\.tools\jdk-21.0.13.1+2-jre).Path
firebase emulators:start --project tettos-carwash --only auth,firestore,storage
node scripts/sembrar.mjs
npm run dev
```

Abra http://127.0.0.1:5173/?emulador=1. El aviso «Modo de prueba» confirma que no está en el negocio. Sin `?emulador=1` la misma dirección usa Firebase real. La siembra solo escribe en el emulador. Las cuentas `@tettos.test` y la contraseña de práctica no sirven en producción.

`npm run test:reglas` usa el proyecto ficticio `demo-tettos`. No es `tettos-carwash`.

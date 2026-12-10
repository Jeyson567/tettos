import { mkdirSync, writeFileSync } from "node:fs";

const menu = `
    <a href="index.html">Inicio</a>
    <a href="servicios.html">Servicios</a>
    <a href="reservar.html">Reservar</a>
    <a href="mis-reservas.html">Mis reservas</a>
    <a href="contacto.html">Contacto</a>
    <a href="login.html" data-visita="fuera">Entrar</a>
    <a href="mi-cuenta.html" data-visita="dentro" hidden>Mi cuenta</a>
    <a href="admin/dashboard.html" data-visita="personal" hidden>Panel</a>`;
const abajo = `
    <a href="index.html">Inicio</a>
    <a href="servicios.html">Servicios</a>
    <a href="reservar.html">Reservar</a>
    <a href="mis-reservas.html">Reservas</a>
    <a href="mi-cuenta.html">Cuenta</a>`;

function publico(titulo, cuerpo, script) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0b0d12">
  <title>${titulo} · TETTO'S Car Wash 2.0</title>
  <link rel="icon" href="assets/logos/logo.jpg">
  <link rel="stylesheet" href="css/publico.css">
  <script type="importmap">
  { "imports": {
    "firebase/app": "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js",
    "firebase/auth": "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js",
    "firebase/firestore": "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js",
    "firebase/storage": "https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js"
  } }
  </script>
</head>
<body class="espera">
  <a class="sr" href="#contenido">Saltar al contenido</a>
  <header class="barra">
    <a class="marca" href="index.html"><img src="assets/logos/logo.jpg" alt="Logo de TETTO'S"><span>TETTO'S<small>Car Wash 2.0 · Poptún</small></span></a>
    <nav class="menu">${menu}</nav>
  </header>
  <main id="contenido" class="pagina">${cuerpo}</main>
  <nav class="abajo">${abajo}</nav>
  <script type="module" src="${script}"></script>
</body>
</html>`;
}

const lateral = `
    <a class="marca" href="index.html"><img src="../assets/logos/logo.jpg" alt="Logo de TETTO'S"><span>TETTO'S<small>Administración</small></span></a>
    <p data-sesion="nombre"></p>
    <p data-sesion="rol"></p>
    <nav>
      <a href="dashboard.html">Tablero</a>
      <a href="reservas.html" data-permiso="reservas.gestionar">Reservas</a>
      <a href="ordenes.html">Órdenes</a>
      <a href="clientes.html" data-permiso="clientes.ver">Clientes</a>
      <a href="vehiculos.html">Vehículos</a>
      <a href="servicios.html" data-permiso="servicios.editar">Servicios</a>
      <a href="empleados.html" data-permiso="personal.editar">Empleados</a>
      <a href="caja.html" data-permiso="caja.gestionar">Caja</a>
      <a href="ventas.html" data-permiso="ingresos.ver">Ventas</a>
      <a href="pagos.html" data-permiso="pagos.registrar">Pagos</a>
      <a href="gastos.html" data-permiso="gastos.ver">Gastos</a>
      <a href="inventario.html" data-permiso="inventario.editar">Inventario</a>
      <a href="fidelizacion.html" data-permiso="fidelizacion.canjear">Fidelización</a>
      <a href="reportes.html" data-permiso="reportes.ver">Reportes</a>
      <a href="configuracion.html" data-permiso="config.editar">Configuración</a>
    </nav>
    <a href="../index.html">Portal del cliente</a>
    <button type="button" data-salir>Cerrar sesión</button>`;

function admin(titulo, cuerpo, script) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${titulo} · Administración TETTO'S</title>
  <link rel="icon" href="../assets/logos/logo.jpg">
  <link rel="stylesheet" href="../css/admin.css">
  <script type="importmap">
  { "imports": {
    "firebase/app": "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js",
    "firebase/auth": "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js",
    "firebase/firestore": "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js",
    "firebase/storage": "https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js"
  } }
  </script>
</head>
<body class="espera">
  <a class="sr" href="#contenido">Saltar al contenido</a>
  <div class="app">
    <aside class="lateral">${lateral}</aside>
    <main id="contenido" class="contenido"><div data-modulo>${cuerpo}</div></main>
  </div>
  <script type="module" src="${script}"></script>
</body>
</html>`;
}

const paginas = {
  "index.html": publico("Inicio", `
    <section class="hero">
      <p class="lugar">Poptún, Petén</p>
      <h1>Lavado automotriz con cita aprobada por el local</h1>
      <p id="resumen">Atención de 08:00 a 18:00. Capacidad de 4 vehículos.</p>
      <div class="fila">
        <a class="btn" href="reservar.html">Solicitar servicio</a>
        <a class="btn linea" href="servicios.html">Ver servicios</a>
        <a class="btn whatsapp" id="whatsapp" href="https://wa.me/50247971559" target="_blank" rel="noopener">WhatsApp</a>
        <a class="btn linea" id="resena" href="#" hidden>Reseña en Google Maps</a>
      </div>
    </section>
    <div class="rejilla rejilla-2">
      <section class="tarjeta"><h2>El local</h2><p id="direccion">Barrio el centro, Poptún, Petén</p><p>Los pagos se hacen en el establecimiento. No hay cobro en línea.</p><p id="config-nota" class="nota" hidden></p></section>
      <section class="tarjeta"><h2>Promociones</h2><div id="promos"><p class="vacio">Cargando promociones…</p></div></section>
    </div>
    <h2>Servicios</h2>
    <div id="servicios" class="rejilla rejilla-3"></div>`, "js/paginas/inicio.js"),
  "servicios.html": publico("Servicios", `
    <h1>Servicios y precios</h1>
    <p>Los precios publicados se confirman cuando el local aprueba la solicitud. Si un servicio no tiene precio, se cotiza en el establecimiento.</p>
    <div id="catalogo" class="rejilla rejilla-3"></div>`, "js/paginas/servicios.js"),
  "reservar.html": publico("Reservar", `
    <h1>Solicitar una reserva</h1>
    <p class="nota">Enviar la solicitud no aparta la hora. El local la aprueba si hay capacidad entre las 08:00 y las 18:00.</p>
    <form class="tarjeta">
      <label class="campo"><span>Vehículo</span><select name="vehiculoId" required></select></label>
      <p>Si no aparece su vehículo, regístrelo en <a href="mis-vehiculos.html">Mis vehículos</a>.</p>
      <fieldset id="servicios"><legend>Servicios</legend></fieldset>
      <label class="campo"><span>Fecha</span><input name="fecha" type="date" required></label>
      <div id="horas" class="horario"></div>
      <label class="campo"><span>Observaciones</span><textarea name="observaciones" maxlength="500"></textarea></label>
      <label class="campo"><span>Cupón, si tiene uno</span><input name="cupon" maxlength="20"></label>
      <button class="btn" type="submit">Enviar solicitud</button>
    </form>`, "js/paginas/reservar.js"),
  "login.html": publico("Entrar", `
    <form class="tarjeta">
      <h1>Entrar</h1>
      <label class="campo"><span>Correo</span><input name="email" type="email" required autocomplete="username"></label>
      <label class="campo"><span>Contraseña</span><input name="password" type="password" required minlength="8" autocomplete="current-password"></label>
      <button class="btn" type="submit">Entrar</button>
      <p id="practica" hidden>Las cuentas de práctica solo existen con el emulador del desarrollador.</p>
      <p><a href="registro.html">Crear cuenta de cliente</a></p>
    </form>`, "js/paginas/login.js"),
  "registro.html": publico("Registro", `
    <form class="tarjeta">
      <h1>Crear cuenta de cliente</h1>
      <label class="campo"><span>Nombre</span><input name="nombre" required maxlength="80"></label>
      <label class="campo"><span>Teléfono</span><input name="telefono" inputmode="tel" maxlength="15"></label>
      <label class="campo"><span>Correo</span><input name="email" type="email" required></label>
      <label class="campo"><span>Contraseña</span><input name="password" type="password" required minlength="8" autocomplete="new-password"></label>
      <button class="btn" type="submit">Registrarme</button>
      <p class="nota">Esta cuenta solo puede ser de cliente. El rol de administrador no se asigna desde aquí.</p>
      <p><a href="login.html">Ya tengo cuenta</a></p>
    </form>`, "js/paginas/registro.js"),
  "mi-cuenta.html": publico("Mi cuenta", `
    <h1 id="nombre">Mi cuenta</h1>
    <p id="correo"></p>
    <p id="telefono"></p>
    <p id="visitas"></p>
    <p id="nivel"></p>
    <div class="fila">
      <a class="btn secundario" href="mis-vehiculos.html">Vehículos</a>
      <a class="btn secundario" href="mis-reservas.html">Reservas</a>
      <a class="btn secundario" href="historial.html">Historial</a>
      <button class="btn peligro" type="button" data-salir>Cerrar sesión</button>
    </div>
    <h2>Avisos</h2>
    <div id="avisos"></div>`, "js/paginas/cuenta.js"),
  "mis-reservas.html": publico("Mis reservas", `<h1>Mis reservas</h1><div id="lista"><p class="vacio">Cargando…</p></div>`, "js/paginas/reservas.js"),
  "mis-vehiculos.html": publico("Mis vehículos", `
    <h1>Mis vehículos</h1>
    <div id="lista"></div>
    <form class="tarjeta">
      <h2>Registrar vehículo</h2>
      <label class="campo"><span>Marca</span><input name="marca" required maxlength="40"></label>
      <label class="campo"><span>Modelo</span><input name="modelo" required maxlength="40"></label>
      <label class="campo"><span>Año</span><input name="anio" type="number" min="1970" required></label>
      <label class="campo"><span>Tipo</span><select name="tipo"></select></label>
      <label class="campo"><span>Color</span><input name="color" required maxlength="30"></label>
      <label class="campo"><span>Placa, si tiene</span><input name="placa" maxlength="10"></label>
      <label class="campo"><span>Fotografía, opcional</span><input name="foto" type="file" accept="image/*"></label>
      <button class="btn">Guardar vehículo</button>
    </form>`, "js/paginas/vehiculos.js"),
  "historial.html": publico("Historial", `<h1>Historial</h1><h2>Servicios</h2><div id="ordenes"></div><h2>Pagos</h2><div id="pagos"></div>`, "js/paginas/historial.js"),
  "contacto.html": publico("Contacto", `
    <h1>Contacto</h1>
    <section class="tarjeta">
      <p id="direccion">Barrio el centro, Poptún, Petén</p>
      <p id="horario">08:00 a 18:00</p>
      <p>Teléfono <span id="telefono">47971559</span></p>
      <p><a class="btn whatsapp" id="whatsapp" href="https://wa.me/50247971559" target="_blank" rel="noopener">Escribir por WhatsApp</a></p>
      <a class="btn secundario" id="resena" href="#" hidden>Dejar reseña en Google Maps</a>
      <p id="sin-resena" hidden>La reseña de Google aparece cuando administración guarda el enlace real del negocio.</p>
    </section>
    <section class="tarjeta">
      <h2>Lobby para QR o NFC</h2>
      <p>Esta dirección se imprime en el código QR o se graba en la etiqueta NFC. El teléfono abre el portal.</p>
      <p id="lobby"></p>
      <p class="nota">El sistema no incluye un lector NFC. La etiqueta se programa con esta dirección.</p>
    </section>`, "js/paginas/contacto.js"),
  "setup.html": publico("Configuración inicial", `
    <h1>Configuración inicial</h1>
    <p>Esta herramienta comprueba el proyecto Firebase existente. No crea administradores por sí sola y no borra datos.</p>
    <section class="tarjeta">
      <h2>Conexión</h2>
      <p>Proyecto <strong id="proyecto"></strong> · dominio <strong id="dominio"></strong></p>
      <p>Authentication: <span data-prueba="auth">Comprobando…</span></p>
      <p>Cloud Firestore: <span data-prueba="firestore">Comprobando…</span></p>
      <p>Storage: <span data-prueba="storage">Comprobando…</span></p>
    </section>
    <section class="tarjeta">
      <h2>Documentos</h2>
      <table><tbody id="colecciones"></tbody></table>
    </section>
    <section class="tarjeta">
      <h2>Primer administrador</h2>
      <ol>
        <li>En Firebase Console, cree el documento <code>sistema/arranque</code> con el correo del dueño y <code>consumido: false</code>.</li>
        <li>Ese correo se registra como cliente en <a href="registro.html">registro</a> e inicia sesión.</li>
        <li>Vuelva aquí y pulse activar. El servidor solo lo acepta si el correo coincide y el documento no se usó.</li>
      </ol>
      <button class="btn" id="activar" type="button">Activar administrador de este correo</button>
    </section>
    <p id="solo-admin" class="nota">Guardar el establecimiento requiere una sesión de administrador.</p>
    <form id="negocio" class="tarjeta" hidden>
      <h2>Establecimiento</h2>
      <label class="campo"><span>Nombre</span><input name="nombre" required></label>
      <label class="campo"><span>Dirección</span><input name="direccion" required></label>
      <label class="campo"><span>Teléfono</span><input name="telefono" required></label>
      <label class="campo"><span>WhatsApp con código de país</span><input name="whatsapp" required></label>
      <label class="campo"><span>Capacidad</span><input name="capacidad" type="number" min="1" max="8" required></label>
      <label class="campo"><span>Apertura</span><input name="apertura" required></label>
      <label class="campo"><span>Cierre</span><input name="cierre" required></label>
      <label class="campo"><span>Enlace de reseña en Google Maps</span><input name="resena" placeholder="https://"></label>
      <label class="check"><input type="checkbox" name="confirmar"> Confirmo que quiero guardar esta configuración sin borrar datos.</label>
      <button class="btn">Guardar configuración</button>
    </form>
    <p id="listo" class="nota" hidden>La configuración del establecimiento quedó guardada. Puede volver a ejecutar esta página para comprobarla.</p>`, "js/paginas/setup.js"),
};

const admins = {
  "admin/index.html": admin("Inicio", `<h1>Panel del local</h1><p id="quien"></p><p>Elija un módulo en el menú. Un cliente que llegue a esta dirección vuelve al portal público.</p><p><a class="btn" href="dashboard.html">Abrir tablero</a></p>`, "../js/admin/entrada.js"),
  "admin/dashboard.html": admin("Tablero", `
    <div class="tope"><h1>Operación de hoy</h1></div>
    <div class="kpis">
      <article class="tarjeta kpi"><strong id="dentro">0</strong><span>Espacios no disponibles</span></article>
      <article class="tarjeta kpi"><strong id="libres">0</strong><span>Espacios libres</span></article>
      <article class="tarjeta kpi"><strong id="pendientes">0</strong><span>Solicitudes pendientes</span></article>
      <article class="tarjeta kpi"><strong id="listas">0</strong><span>Listos para entregar</span></article>
    </div>
    <div class="kpis" id="ingresos" hidden>
      <article class="tarjeta kpi"><strong id="hoy">Q0.00</strong><span>Ingresos de hoy</span></article>
      <article class="tarjeta kpi"><strong id="mes">Q0.00</strong><span>Ingresos del mes</span></article>
    </div>
    <h2>Solicitudes por aprobar</h2><div id="avisos"></div>`, "../js/admin/dashboard.js"),
  "admin/clientes.html": admin("Clientes", `<div class="tope"><h1>Clientes</h1><input id="filtro" placeholder="Buscar nombre, teléfono o correo"></div><div id="lista"></div>`, "../js/admin/clientes.js"),
  "admin/vehiculos.html": admin("Vehículos", `<h1>Vehículos</h1><div id="lista"></div>`, "../js/admin/vehiculos.js"),
  "admin/reservas.html": admin("Reservas", `<h1>Reservas</h1><div id="lista"></div>`, "../js/admin/reservas.js"),
  "admin/servicios.html": admin("Servicios", `
    <div class="tope"><h1>Catálogo</h1><button class="btn" id="cargar" type="button">Cargar catálogo publicado</button></div>
    <div id="lista"></div>
    <form class="tarjeta"><h2>Nuevo o actualizar</h2>
      <label class="campo"><span>Identificador</span><input name="id" required></label>
      <label class="campo"><span>Nombre</span><input name="nombre" required></label>
      <label class="campo"><span>Resumen</span><input name="resumen" required></label>
      <label class="campo"><span>Descripción</span><textarea name="descripcion" required></textarea></label>
      <label class="campo"><span>Precio en quetzales, vacío si se cotiza</span><input name="precio" type="number" min="0" step="0.01"></label>
      <label class="campo"><span>Duración en minutos</span><input name="duracion" type="number" min="10" required></label>
      <button class="btn">Guardar servicio</button>
    </form>`, "../js/admin/servicios.js"),
  "admin/ordenes.html": admin("Órdenes", `<h1>Órdenes de trabajo</h1><div id="lista"></div>`, "../js/admin/ordenes.js"),
  "admin/empleados.html": admin("Empleados", `
    <h1>Empleados</h1><div id="lista"></div>
    <form class="tarjeta"><h2>Crear usuario de personal</h2>
      <label class="campo"><span>Nombre</span><input name="nombre" required></label>
      <label class="campo"><span>Correo</span><input name="email" type="email" required></label>
      <label class="campo"><span>Contraseña temporal</span><input name="password" type="password" minlength="8" required></label>
      <label class="campo"><span>Puesto</span><select name="role"></select></label>
      <button class="btn">Crear</button>
    </form>
    <p class="nota">El rol queda en Firestore. Cambiar esta página no concede permisos.</p>`, "../js/admin/empleados.js"),
  "admin/caja.html": admin("Caja", `
    <h1>Caja</h1><div id="estado"></div>
    <form id="apertura" class="tarjeta"><h2>Abrir caja</h2><label class="campo"><span>Fondo inicial</span><input name="fondo" type="number" min="0" step="0.01" value="0"></label><button class="btn">Abrir</button></form>
    <form id="movimiento" class="tarjeta" hidden><h2>Movimiento</h2><label class="campo"><span>Tipo</span><select name="tipo"><option value="ingreso">Ingreso</option><option value="egreso">Egreso</option></select></label><label class="campo"><span>Monto</span><input name="monto" type="number" min="0.01" step="0.01" required></label><label class="campo"><span>Motivo</span><input name="motivo" required></label><button class="btn">Registrar</button></form>
    <form id="cierre" class="tarjeta" hidden><h2>Cerrar caja</h2><label class="campo"><span>Efectivo contado</span><input name="contado" type="number" min="0" step="0.01" required></label><label class="campo"><span>Observación</span><input name="observacion"></label><button class="btn peligro">Cerrar</button></form>
    <h2>Cierres</h2><div id="historial"></div>`, "../js/admin/caja.js"),
  "admin/ventas.html": admin("Ventas", `<h1>Ventas de hoy</h1><p class="tarjeta kpi"><strong id="total">Q0.00</strong><span>Cobrado hoy</span></p><div id="lista"></div>`, "../js/admin/ventas.js"),
  "admin/pagos.html": admin("Pagos", `<h1>Pagos</h1><p>El cobro se registra dentro de la orden, con la caja abierta.</p><div id="lista"></div>`, "../js/admin/pagos.js"),
  "admin/gastos.html": admin("Gastos", `
    <h1>Gastos</h1>
    <form class="tarjeta"><label class="campo"><span>Categoría</span><input name="categoria" required maxlength="40"></label><label class="campo"><span>Descripción</span><input name="descripcion" required maxlength="200"></label><label class="campo"><span>Monto</span><input name="monto" type="number" min="0.01" step="0.01" required></label><label class="campo"><span>Responsable</span><input name="responsable"></label><label class="campo"><span>Comprobante</span><input name="comprobante"></label><button class="btn">Registrar gasto</button></form>
    <div id="lista"></div>`, "../js/admin/gastos.js"),
  "admin/inventario.html": admin("Inventario", `
    <h1>Inventario</h1><div id="lista"></div>
    <form class="tarjeta"><h2>Entrada, salida o ajuste</h2>
      <label class="campo"><span>Identificador, vacío si es nuevo</span><input name="id"></label>
      <label class="campo"><span>Nombre</span><input name="nombre" required></label>
      <label class="campo"><span>Movimiento</span><select name="tipo"><option value="entrada">Entrada</option><option value="salida">Salida</option><option value="ajuste">Ajuste</option></select></label>
      <label class="campo"><span>Cantidad</span><input name="cantidad" type="number" min="1" required></label>
      <label class="campo"><span>Mínimo</span><input name="minimo" type="number" min="0" value="1"></label>
      <button class="btn">Guardar</button>
    </form>`, "../js/admin/inventario.js"),
  "admin/fidelizacion.html": admin("Fidelización", `<h1>Fidelización</h1><p>Beneficio al llegar a <span id="umbral"></span> visitas entregadas. Se registra una sola vez por nivel.</p><div id="lista" class="kpis"></div>`, "../js/admin/fidelizacion.js"),
  "admin/reportes.html": admin("Reportes", `
    <h1>Reportes</h1>
    <div class="kpis">
      <article class="tarjeta kpi"><strong id="hoy">Q0.00</strong><span>Ventas de hoy</span></article>
      <article class="tarjeta kpi"><strong id="mes">Q0.00</strong><span>Ventas del mes</span></article>
      <article class="tarjeta kpi"><strong id="gastos">Q0.00</strong><span>Gastos del mes</span></article>
      <article class="tarjeta kpi"><strong id="utilidad">Q0.00</strong><span>Utilidad estimada</span></article>
    </div>
    <h2>Servicios entregados</h2><div id="servicios"></div>
    <p class="nota">La utilidad resta los gastos registrados a los ingresos del mes.</p>`, "../js/admin/reportes.js"),
  "admin/configuracion.html": admin("Configuración", `
    <form class="tarjeta"><h1>Configuración</h1>
      <label class="campo"><span>Nombre</span><input name="nombre"></label>
      <label class="campo"><span>Dirección</span><input name="direccion"></label>
      <label class="campo"><span>Teléfono</span><input name="telefono"></label>
      <label class="campo"><span>WhatsApp</span><input name="whatsapp"></label>
      <label class="campo"><span>Capacidad</span><input name="capacidad" type="number" min="1" max="8"></label>
      <label class="campo"><span>Apertura</span><input name="apertura"></label>
      <label class="campo"><span>Cierre</span><input name="cierre"></label>
      <label class="campo"><span>Visitas para frecuente</span><input name="frecuente" type="number"></label>
      <label class="campo"><span>Días de recordatorio</span><input name="recordatorio" type="number"></label>
      <label class="campo"><span>Enlace de Google Maps</span><input name="resena"></label>
      <p class="nota">La zona horaria queda en America/Guatemala, la moneda en GTQ y el intervalo en 30 minutos.</p>
      <button class="btn">Guardar</button>
    </form>`, "../js/admin/configuracion.js"),
};

mkdirSync("admin", { recursive: true });
for (const [ruta, html] of Object.entries({ ...paginas, ...admins })) writeFileSync(ruta, html);
console.log("paginas", Object.keys(paginas).length + Object.keys(admins).length);

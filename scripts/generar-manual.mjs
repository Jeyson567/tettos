import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import PDFDocument from "pdfkit";

await mkdir("documentacion", { recursive: true });
const salida = "documentacion/MANUAL_COMPLETO_TETTOS_CAR_WASH_2.0.pdf";
const doc = new PDFDocument({
  size: "A4",
  margins: { top: 58, bottom: 54, left: 56, right: 56 },
  bufferPages: true,
  compress: false,
  info: {
    Title: "Manual completo de TETTO'S Car Wash 2.0",
    Author: "TETTO'S Car Wash 2.0",
    Subject: "Uso y administración del sistema en Poptún, Petén",
  },
});
doc.pipe(createWriteStream(salida));

const indice = [];
let numeroPagina = 1;
doc.on("pageAdded", () => { numeroPagina += 1; });

function asegurarEspacio(alto) {
  if (doc.y + alto > 770) doc.addPage();
}
function titulo(texto) {
  asegurarEspacio(48);
  indice.push({ texto, pagina: numeroPagina });
  doc.moveDown(0.5);
  doc.fillColor("#2f6bff").font("Helvetica-Bold").fontSize(16).text(texto, { width: 480 });
  doc.moveDown(0.25);
  doc.fillColor("#1a1a1a").font("Helvetica").fontSize(11);
}
function sub(texto) {
  asegurarEspacio(32);
  doc.moveDown(0.35);
  doc.fillColor("#0b0d12").font("Helvetica-Bold").fontSize(12).text(texto, { width: 480 });
  doc.moveDown(0.15);
  doc.fillColor("#1a1a1a").font("Helvetica").fontSize(11);
}
function p(texto) {
  doc.font("Helvetica").fontSize(11).fillColor("#1a1a1a").text(texto, { width: 480, align: "justify", lineGap: 2 });
  doc.moveDown(0.35);
}
function item(texto) {
  doc.font("Helvetica").fontSize(11).fillColor("#1a1a1a").text(`•  ${texto}`, { width: 480, lineGap: 1 });
}

doc.rect(0, 0, 595, 842).fill("#0b0d12");
doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(28).text("TETTO'S", 56, 180, { width: 480 });
doc.font("Helvetica").fontSize(20).fillColor("#9eb6ff").text("Car Wash 2.0", 56, 218);
doc.moveTo(56, 258).lineTo(220, 258).strokeColor("#2f6bff").lineWidth(3).stroke();
doc.fillColor("#ffffff").font("Helvetica").fontSize(14).text("Manual completo de uso y administración", 56, 280, { width: 460 });
doc.fontSize(12).fillColor("#d5def5").text("Poptún, Petén, Guatemala", 56, 308);
doc.text("Versión del sistema 2.0.0", 56, 360);
doc.text("Fecha del manual: 9 de diciembre de 2026", 56, 378);
doc.text("Alcance: operación diaria del establecimiento TETTO'S. No es un manual de un producto genérico.", 56, 408, { width: 460 });
doc.fontSize(10).fillColor("#9eb6ff").text("Los pagos son presenciales. WhatsApp Business API y los cobros en línea no están conectados.", 56, 720, { width: 460 });

doc.addPage();
const paginaIndice = numeroPagina - 1;
doc.addPage();

titulo("1. Qué es el sistema");
p("TETTO'S Car Wash 2.0 es la herramienta de operación del car wash en Barrio el centro, Poptún, Petén. Sirve para que el cliente conozca servicios, pida una cita y siga su vehículo, y para que el local apruebe, reciba, lave, cobre y entregue sin perder el cupo de cuatro vehículos.");
p("No es una página solo informativa. Una solicitud no es una reserva confirmada. El cliente envía la solicitud. Recepción o administración la aprueba si hay horario y capacidad. El dinero se cobra en el establecimiento y queda ligado a la orden de trabajo.");
sub("Módulos que trabajan juntos");
item("Catálogo, promociones y cupones.");
item("Cuentas de cliente, vehículos y cotizaciones.");
item("Solicitudes, reservas, agenda y cuatro espacios físicos.");
item("Órdenes de trabajo, inspección, estados y fotografías.");
item("Pagos locales, caja, historial y evaluación.");
item("Tablero, clientes, personal, configuración, avisos y auditoría.");
item("Lobby con la dirección para QR o NFC, gastos, inventario, visitas y reportes.");
p("La zona horaria es America/Guatemala, la moneda es el quetzal (GTQ) y el idioma de la interfaz es español. Esos tres valores no se cambian desde la pantalla de configuración.");

titulo("2. Requisitos y dispositivos");
p("El cliente y el personal entran con un navegador actualizado en teléfono, tableta o computadora. La interfaz está pensada primero para el teléfono: la barra inferior lleva a Inicio, Servicios, Reservar, Reservas y Cuenta. En el panel del local, la barra lleva a Tablero, Reservas, Espacios, Órdenes y Más. En una pantalla ancha aparecen además los enlaces superiores.");
p("Hace falta conexión a internet para guardar. Si el navegador está sin conexión, la operación no se envía y la pantalla lo dice. No queda un cobro o una aprobación a medias solo porque se haya tocado el botón.");
p("El uso normal es abrir https://jeyson567.github.io/tettos/ en el navegador del teléfono, la tableta o la computadora. No se instala Java, no se inicia un emulador y no se abre una terminal. Firebase guarda las cuentas, los datos y las fotografías. El sitio no está en Firebase Hosting.");
p("El cliente usa páginas separadas: inicio, servicios, reservar, entrar, registro, mi cuenta, mis reservas, mis vehículos, historial y contacto. El personal usa las páginas de admin, con menú lateral. Un cliente que abra una dirección de admin vuelve al portal. setup.html comprueba Authentication, Firestore y Storage, muestra qué documentos faltan y explica cómo crear sistema/arranque en la consola. No asigna administrador si el correo no está autorizado en ese documento, no guarda contraseñas y no borra datos. Guardar el establecimiento pide confirmación y solo lo acepta un administrador.");
p("El aviso «Modo de prueba» solo aparece si un desarrollador entra con el parámetro emulador=1. Esas cuentas de ensayo no existen en el negocio.");

titulo("3. Inicio y cierre de sesión");
sub("Cliente");
p("En Entrar escriba el correo y la contraseña, o cree una cuenta en «Crear cuenta de cliente». La cuenta nueva solo puede ser de cliente. Nadie se convierte en administrador cambiando el navegador. Después de entrar, el sistema abre el inicio.");
sub("Personal");
p("Administración, recepción, operador y caja entran con el correo que les creó un administrador. Al entrar, el sistema abre el tablero. Para salir, vaya a Cuenta (cliente) o a Más (personal) y use Cerrar sesión.");
sub("Primer administrador en producción");
p("Un desarrollador con acceso a la consola de Firebase crea el documento sistema/arranque con el correo del dueño y consumido en falso. Esa persona se registra como cliente y, si el correo coincide, puede activar el administrador una sola vez. En el emulador de práctica esa activación ya está consumida y existen cuentas de ensayo. No use esas contraseñas en el negocio real.");

titulo("4. Interfaz y navegación");
p("El encabezado negro muestra el logo y el nombre TETTO'S. Los botones azules ejecutan la acción principal. El verde abre WhatsApp en el teléfono, con un enlace wa.me al número 50247971559. No envía un mensaje por una API. El amarillo marca avisos o estados pendientes. El rojo se usa para cancelar o cerrar caja.");
p("Si una lista está vacía, la pantalla lo dice en lugar de inventar cifras. El tablero en cero significa que todavía no hay movimientos de ese tipo en Firestore. Los errores aparecen en un aviso breve, por ejemplo «El monto es mayor que el saldo pendiente».");

titulo("5. Catálogo");
p("Entre con administrador a Más y luego Catálogo. Si el catálogo aún no existe, use «Cargar catálogo publicado». Eso crea los servicios con los precios que ya estaban en los afiches: Básico desde Q50, Servicio 2.0 Q100, Fresh Q100 (P) y Q110 (G), Plus Q200 y Premium Q350. Los servicios sueltos, como motor, prelavado, encerado, chasis, alfombras y cuero, quedan sin precio fijo: se cotizan.");
p("Para crear o cambiar un servicio, llene identificador, nombre, resumen, descripción, precio (vacío si se cotiza) y duración estimada en minutos, y guarde. El identificador no debe cambiarse después si ya hay reservas con ese servicio. Activar o desactivar usa el botón de cada tarjeta. Un servicio inactivo no aparece al cliente.");
p("La duración es una estimación para calcular el horario. No es una promesa de entrega al minuto. El texto de motor y chasis no promete reparación mecánica. Las imágenes corresponden a cada servicio y el logo no se altera. Cambiar el precio del catálogo no reescribe el precio de una orden ya creada.");
sub("Tipos de vehículo y Fresh");
p("Los tipos son sedán, hatchback, SUV, pickup, camioneta, motocicleta y otro. En Fresh, P corresponde a sedán y hatchback, y G a SUV, pickup y camioneta. Motocicleta y otro se cotizan. Esa clasificación es una decisión editable del catálogo, no un dato nuevo inventado en cada venta.");

titulo("6. Guía del cliente");
sub("Vehículo");
p("En Cuenta, Vehículos, registre marca, modelo, año, tipo, color y, si quiere, placa y fotografía. La placa puede ir vacía. Si otra persona ya tiene esa placa activa, el sistema no la duplica. Un cliente no edita el vehículo de otra persona.");
sub("Solicitar servicio");
p("En Reservar elija el vehículo, uno o más servicios, la fecha y un horario. Los horarios pasados dicen «pasada». Si el servicio no cabe antes del cierre, el horario sale como lleno. Elija la hora, escriba observaciones o un cupón si tiene uno, y envíe. El mensaje de la pantalla recuerda que enviar no confirma la reserva.");
p("El precio mostrado es el publicado en ese momento. Si el servicio dice «por cotizar» o «desde», recepción debe confirmar el precio antes de aprobar. El cupón solo se aplica cuando el precio ya es conocido y el cupón está vigente y no agotado.");
sub("Seguimiento, historial y evaluación");
p("En Reservas se ve el estado: solicitud recibida, pendiente de aprobación, reserva aprobada, vehículo recibido, en inspección, en proceso, en revisión final, listo para entregar, entregado o cancelado. El cliente no cambia esos estados. Puede cancelar su solicitud pendiente. En Historial aparecen las órdenes entregadas o canceladas, con fecha, vehículo, total y estado de pago.");
p("Cuando la orden está entregada, el enlace de seguimiento lleva a Evaluar. Califique atención y servicio del 1 al 5 y, si quiere, escriba un comentario o un inconveniente. Solo hay una evaluación por orden. Si vuelve a entrar, verá que ya fue evaluada.");
sub("Cotización y WhatsApp");
p("En Cotizar elija vehículo y servicios y envíe el detalle. Recepción responde desde Más, Cotizaciones. El botón de WhatsApp abre el chat del número del local. El sistema no marca ese mensaje como enviado por una integración, porque esa integración no existe.");

titulo("7. Recepción: solicitudes y llegada");
p("En Reservas del panel se ven las solicitudes pendientes y las del día. Abra una para ver cliente, teléfono, vehículo, servicios y observaciones. Si hay precios por confirmar, escríbalos y use Guardar precios. No puede quedar por debajo del precio «desde» publicado. Un precio de cero exige motivo.");
p("Aprobar vuelve a comprobar horario y cupo. Si los cuatro lugares de esa hora ya están ocupados, la aprobación no procede. Rechazar pide un motivo. Reprogramar pide la nueva fecha y hora y mueve el cupo: la hora vieja no se queda ocupada. No se presentó libera el cupo de una reserva aprobada a la que el cliente no llegó.");
p("Recibir vehículo crea la orden de trabajo, ocupa un espacio físico y asigna el número correlativo, por ejemplo OT-000001. Ingreso sin reserva, en Órdenes, hace lo mismo para quien llega sin cita: también consume un horario y un espacio. No se puede recibir un quinto vehículo si los cuatro espacios están tomados.");

titulo("8. Los cuatro espacios");
p("Espacios muestra cuatro bahías. El estado del espacio no es el mismo que el de la reserva. Una reserva aprobada ocupa cupo en la agenda. El espacio físico pasa a ocupado cuando el vehículo entra.");
item("Disponible: no hay vehículo.");
item("Reservado: apartado para una llegada, cuando se use esa marca.");
item("Ocupado: el vehículo está en el local.");
item("Pendiente de liberación: ya se entregó y el espacio aún no se limpia.");
item("En limpieza: se está preparando el espacio. Después se usa Liberar espacio.");
p("Entregar el vehículo libera el cupo de la agenda de inmediato y deja el espacio en pendiente de liberación. No vuelve a disponible solo. Recepción o administración pasa a limpieza y luego libera. Un administrador no puede saltar de ocupado a disponible sin escribir el motivo. La salida normal, de limpieza a disponible, no pide motivo.");

titulo("9. Órdenes de trabajo");
p("Cada orden guarda el número, el cliente, el vehículo, los servicios con el precio acordado, los adicionales, el descuento, lo pagado, el saldo, la inspección, las fotografías y los cambios de estado. El cliente ve el progreso. El personal avanza con los botones del estado siguiente.");
p("Recepción puede pasar de recibido a inspección, a proceso, a revisión final, a listo para entregar y a entregado, y puede cancelar mientras no esté entregada. El operador, cuando la orden está en proceso o en revisión, puede avanzar o devolver entre proceso, revisión final y listo. No cobra ni entrega. Caja no cambia el estado del lavado.");
p("La inspección inicial registra rayones, golpes, daños, objetos dentro del vehículo, condición y la observación del cliente. Conviene hacerla al recibir, para evitar discusiones después. El formulario sigue disponible en recibido y en inspección.");
p("Un servicio adicional pide nombre, precio y motivo. El descuento pide monto y motivo, y no puede dejar el total por debajo de lo ya cobrado. Cancelar la orden pide motivo. Entregar pide confirmación y solo aparece si el saldo es cero, si no hay cargo, o si un administrador autorizó la entrega con saldo y él mismo entrega. Recepción no puede entregar con saldo aunque exista el botón de autorización.");
sub("Fotografías");
p("En la orden, elija Antes, Durante, Después o Inspección, seleccione la imagen y suba. La foto se reduce antes de guardarse. Si no cabe o no es una imagen, no se registra como guardada. El cliente de esa orden puede ver luego la evidencia de su vehículo. Otro cliente no. Esta carga usa Firebase Storage. En la prueba de navegador del 9 de diciembre de 2026 se comprobó el resto del flujo; la subida de una fotografía real quedó pendiente de una prueba con archivo en el emulador de Storage.");

titulo("10. Clientes y vehículos");
p("Más, Clientes, lista a las personas con rol cliente, su teléfono y cuántas entregas llevan. A la quinta entrega, con la configuración inicial, se marca como cliente frecuente. Operador no abre ese listado. Recepción, caja y administración sí.");
p("Los vehículos pertenecen a su dueño. El personal los ve al recibir o al hacer un ingreso directo. Cambiar de propietario no es una acción del cliente sobre el auto de otro.");

titulo("11. Pagos");
p("Los métodos iniciales son efectivo, transferencia y otro. Solo están activos los que la configuración deja activos. El pago se registra en la orden, con la caja abierta. El monto no puede superar el saldo. Un pago parcial deja el estado en pago parcial. Al cubrir el saldo queda pagado.");
p("El mismo intento no se cobra dos veces: si la operación se repite por un doble toque antes de confirmarse, se reconoce como ya registrada. Un intento con el mismo identificador y otro monto se rechaza. No se marca la orden como pagada si no hay un pago válido.");
p("Anular un pago es de administrador. No reescribe un cierre de caja ya hecho. Si el efectivo de ese pago salió de otra sesión, la anulación necesita suficiente efectivo en la caja abierta de ahora. La transferencia no mueve el efectivo esperado.");
p("Autorizar entrega con saldo pide un motivo y solo lo hace administración. Aun así, la entrega la debe completar un administrador.");

titulo("12. Caja");
p("Más, Caja. Si no hay caja abierta, indique el fondo inicial y use Abrir. No se pueden abrir dos a la vez. Con la caja abierta se ven el fondo, el efectivo esperado y los movimientos.");
p("Un ingreso o un egreso pide monto y motivo. El egreso no puede dejar el efectivo esperado en negativo. El cierre pide el efectivo contado y una observación. El sistema guarda lo esperado, lo contado y la diferencia, también si hay faltante o sobrante. El historial de cierres no se borra al anular un pago posterior.");
p("En la prueba del 9 de diciembre de 2026 se abrió la caja con Q200.00, se cobraron Q40.00 y luego Q60.00 en efectivo, y el tablero mostró Q100.00 de ingreso del día. Un intento de cobrar Q100.00 cuando el saldo era Q60.00 fue rechazado y el saldo no cambió.");

titulo("13. Tablero y cómo leerlo");
p("El tablero lee Firestore. Muestra espacios no disponibles, espacios libres, solicitudes pendientes y vehículos listos para entregar. Administración y caja ven además los ingresos del día, los del mes, las cancelaciones del mes, el promedio por entrega del mes y los servicios entregados. Recepción y operador no ven los ingresos. Si no hay entregas, el promedio sale en cero y la lista de servicios dice que aún no hay entregas contabilizadas. No hay gráficos con números de relleno.");

titulo("14. Promociones, cupones y clientes frecuentes");
p("En Más, Promociones, el administrador crea una promoción con nombre, descripción, tipo (porcentaje o monto), valor, código, usos máximos y fechas. El código solo usa letras y números. El cupón se descuenta al solicitar, si el precio es conocido, y el uso se cuenta al aprobar. Un cupón agotado o vencido no se aplica. El precio histórico de la orden no cambia si después se edita la promoción.");
p("No hay una campaña automática de recordatorio. Si pasó el número de días configurado desde la última entrega, el historial del cliente le sugiere escribir al local y le ofrece el botón de WhatsApp. El sistema no envía ese mensaje por su cuenta.");

titulo("15. Avisos y WhatsApp");
p("Los avisos son internos. El cliente los ve en Cuenta. El personal ve los del local en el tablero y puede marcarlos como leídos. Hay avisos al recibir la solicitud, al aprobar, rechazar o reprogramar, y en los cambios importantes de la orden. El campo de envío por WhatsApp permanece en falso. No existe WhatsApp Business API ni notificaciones push. El único WhatsApp real es el enlace wa.me del botón verde.");

titulo("16. Usuarios, roles y permisos");
p("El rol vive en la ficha del usuario en Firestore. Las reglas del servidor lo exigen. Ocultar un botón no es la protección.");
item("Administrador: configuración, catálogo, promociones, personal, reservas, órdenes, inspección, entrega, autorización de saldo, pagos, anulación, caja, descuentos, clientes, auditoría e ingresos.");
item("Recepción: reservas, recibir vehículos, inspección, estados hasta la entrega si está pagada, cancelar, clientes y cotizaciones. No cobra ni ve el ingreso del tablero.");
item("Operador: consulta el trabajo y avanza las etapas de proceso, revisión y listo. Puede registrar fotografías. No cobra, no entrega, no cancela y no lista clientes.");
item("Caja: abre y cierra caja, registra pagos y descuentos, consulta órdenes e ingresos. No cambia el estado del lavado ni entrega.");
item("Cliente: sus vehículos, sus solicitudes, su seguimiento, su historial y una evaluación por orden. No aprueba, no cobra y no lee datos de otros clientes.");
p("Crear personal está en Más, Personal. Pide nombre, correo, contraseña temporal y rol. La sesión del administrador no se reemplaza por la del usuario nuevo. El nuevo usuario entra después con esa contraseña y debe cambiarla en el primer uso real. Esa pantalla no existe como «olvidé mi contraseña» automática: el restablecimiento de correo depende de Firebase Authentication y hay que probarlo con el proyecto real antes de prometerlo.");

titulo("17. Configuración");
p("Más, Configuración, solo administración. Se puede cambiar nombre, dirección, teléfono, WhatsApp, capacidad de 1 a 8, apertura, cierre, visitas para cliente frecuente y días para el recordatorio. El horario permitido por las reglas va de 06:00 a 20:00, con apertura anterior al cierre. El intervalo queda fijo en 30 minutos. La capacidad no puede bajar de los espacios que en ese momento no están disponibles.");
p("La pantalla no enciende la API de WhatsApp ni los pagos en línea. Esas opciones permanecen apagadas aunque alguien intente forzarlas. Los siete días abiertos son el valor inicial y se pueden ajustar en los datos de configuración si el local cierra un día. La moneda GTQ y la zona America/Guatemala se conservan.");

titulo("18. Historial y auditoría");
p("El historial del cliente muestra sus órdenes terminadas. La auditoría, en Más, Auditoría, solo la lee el administrador. Cada aprobación, precio confirmado, pago, anulación, descuento y cambio de espacio relevante deja acción, fecha y responsable. Los registros de auditoría no se editan ni se borran desde la aplicación.");

titulo("19. Seguridad y fotografías");
p("Un visitante sin sesión no lee vehículos ni órdenes. Un cliente no lee el vehículo, la orden, el pago ni las fotos de otro. No puede crear un pago ni aprobar su propia reserva. No puede cambiar su rol a administrador si no existe el arranque autorizado de una sola vez. Operador no lista todas las fichas de clientes.");
p("Las placas se consultan de una en una para impedir duplicados. Quien conoce una placa puede saber qué identificador interno la tiene. No hay un listado público de placas. Las fotografías de órdenes solo las sube el personal mientras la orden sigue abierta, y el cliente solo lee las de su orden.");
p("La clave web se tomó de la aplicación «tettos» del proyecto tettos-carwash. Un intento de entrada con un correo que no existe respondió «Correo o contraseña incorrectos», así que la clave es aceptada. La captura de configuración no se muestra en el sitio ni debe subirse a GitHub.");

titulo("20. Cuando algo sale mal");
sub("Internet caído");
p("Si el navegador está desconectado, la operación no se envía. Recargue al volver la conexión y revise la lista antes de repetir un cobro. El cobro repetido con la misma operación no debe duplicar el dinero.");
sub("Pago interrumpido");
p("Mire el saldo de la orden y la caja. Si el saldo ya bajó, el pago quedó. Si no bajó, regístrelo de nuevo. No cierre la caja hasta cuadrar.");
sub("Reserva duplicada o sin cupo");
p("El sistema rechaza otra solicitud activa del mismo vehículo, fecha y hora. También rechaza la quinta aprobación simultánea. Si dos personas aprueban a la vez, solo entra la que todavía encuentra cupo.");
sub("Fotografía que no carga");
p("Use una imagen más pequeña. Si el aviso dice que no se guardó, no está en la orden. Puede intentar de nuevo mientras la orden no esté entregada ni cancelada.");
sub("Orden o espacio que no avanza");
p("Revise el estado actual. El operador no entrega. La entrega con saldo no aparece para recepción. Si un espacio sigue pendiente de liberación después de entregar, pásele a limpieza y libérelo. No lo deje ocupado.");
sub("Sesión expirada");
p("Vuelva a Entrar. La operación que no mostró «Listo» no debe darse por hecha. Confirme en la orden o en la caja.");
sub("Caja con diferencia");
p("Cierre con el monto contado de verdad. La diferencia queda en el historial. No la oculte cambiando un pago viejo.");

titulo("21. Preguntas frecuentes");
p("¿La solicitud ya apartó mi hora? No. Aparta la hora cuando el local la aprueba.");
p("¿Puedo pagar por la página? No. El cobro es en el local. No hay pago con tarjeta en línea.");
p("¿Por qué no veo un horario? Porque ya pasó, porque el servicio no termina antes del cierre o porque la configuración todavía no está guardada.");
p("¿Puedo evaluar dos veces? No. La segunda vez la pantalla informa que ya existe la evaluación.");
p("¿El operador puede cobrar? No. Esa acción está reservada a caja y administración, y el servidor la rechaza si otro rol la intenta.");
p("¿Qué hago si el cliente no llega? En la reserva aprobada use No se presentó. El cupo se libera.");

titulo("22. Copias de seguridad y recuperación");
p("Los datos vivos están en Cloud Firestore y los archivos en Cloud Storage del proyecto tettos-carwash. La copia de producción se hace desde la consola de Google, con una exportación programada del proyecto, no desde esta carpeta. Antes de un cambio grande, exporte Firestore y anote la fecha.");
p("Para recuperar, restaure la exportación en un proyecto de ensayo primero y compruebe una orden, un pago y una caja. No restaure encima de producción sin esa prueba. El emulador local se borra al cerrarlo: no es el respaldo del negocio. Las cuentas de práctica y el vehículo Toyota Corolla de ensayo solo existen ahí.");
p("Si una caja quedó abierta por un cierre fallido, no abra otra. Termine el cierre con el efectivo contado. Si una orden quedó en listo para entregar y el cliente ya se fue con el pago registrado, complete Entregado y libere el espacio.");

titulo("23. Glosario");
item("Solicitud: pedido del cliente, todavía sin cupo ocupado.");
item("Reserva aprobada: el local confirmó fecha y hora. Ocupa cupo.");
item("Cupo: cuántos vehículos caben a la misma hora. Inicialmente cuatro.");
item("Espacio: bahía física. También hay cuatro.");
item("Orden de trabajo: expediente del vehículo desde que entra hasta que sale.");
item("Saldo: lo que falta por cobrar. Total menos lo pagado y considerando el descuento.");
item("Caja: sesión de dinero en efectivo del turno, con fondo, movimientos y cierre.");
item("Aviso interno: notificación dentro del sistema. No es un WhatsApp.");

titulo("24. Anexo: estados");
p("Reserva: pendiente de aprobación, aprobada, rechazada, cancelada, no se presentó, atendida. Orden: recibida, en inspección, en proceso, en revisión final, listo para entregar, entregado, cancelada. Pago: pendiente, parcial, pagado, sin cargo. Espacio: disponible, reservado, ocupado, en limpieza, pendiente de liberación.");
p("Funciones listas en esta versión: catálogo administrable, cuentas, vehículos, solicitudes con cupo real, aprobación, reprogramación, no asistencia, ingreso directo, órdenes, inspección, estados por rol, pagos parciales y totales, rechazo de excedente, caja, tablero con datos reales, promociones, cotizaciones, avisos internos, configuración, auditoría, evaluación única y lobby. El lobby muestra la dirección pública para imprimir un QR o programar una etiqueta NFC. No hay un lector NFC dentro del sistema. La reseña de Google Maps solo aparece si administración guarda un enlace https real de Google.");
p("Gastos, inventario y el canje de cliente frecuente están en la aplicación y en las reglas del repositorio. Esas reglas nuevas no se publicaron en producción: hasta publicarlas, esas pantallas avisan que la operación no está autorizada y no escriben datos. Las visitas que ve el cliente salen de las entregas ya registradas. Los reportes de ingresos salen de las métricas reales; los gastos del mes aparecen cuando la colección esté autorizada.");
p("Funciones no activas: WhatsApp Business API, notificaciones push, pagos en línea, App Check y Cloud Functions desplegadas. La aprobación, el cupo, el pago y la caja se controlan con transacciones y reglas de Firestore, no solo con la pantalla.");

doc.addPage();
doc.fillColor("#1a1a1a").font("Helvetica").fontSize(9).text("Captura del portal público en teléfono, tomada el 9 de diciembre de 2026 contra el proyecto tettos-carwash. El aviso indica que la configuración del negocio todavía no está guardada. La reseña de Google no aparece porque no hay un enlace guardado.", 56, 58, { width: 480 });
doc.image("documentacion/capturas/inicio-movil.png", 150, 100, { fit: [280, 520], align: "center" });

doc.switchToPage(paginaIndice);
doc.fillColor("#2f6bff").font("Helvetica-Bold").fontSize(16).text("Índice", 56, 58, { width: 480, lineBreak: false });
let y = 88;
doc.font("Helvetica").fontSize(10).fillColor("#1a1a1a");
for (const entrada of indice) {
  doc.text(entrada.texto, 56, y, { width: 400, lineBreak: false });
  doc.text(String(entrada.pagina), 470, y, { width: 50, align: "right", lineBreak: false });
  y += 16;
}

const rango = doc.bufferedPageRange();
for (let i = rango.start; i < rango.start + rango.count; i += 1) {
  doc.switchToPage(i);
  const margen = doc.page.margins.bottom;
  doc.page.margins.bottom = 0;
  doc.font("Helvetica").fontSize(8).fillColor("#5c6578").text(
    `TETTO'S Car Wash 2.0  ·  Manual de uso  ·  9 de diciembre de 2026  ·  Página ${i + 1} de ${rango.count}`,
    56,
    812,
    { width: 483, align: "center", lineBreak: false },
  );
  doc.page.margins.bottom = margen;
}

doc.end();
await new Promise((resolver) => doc.on("end", resolver));
console.log(indice.map((e) => `${e.pagina} ${e.texto}`).join("\n"));
console.log(`Manual escrito en ${salida}`);

# INSTRUCCIONES ADICIONALES OBLIGATORIAS PARA CURSOR — TETTO'S CAR WASH 2.0

Estas instrucciones complementan el PROMPT MAESTRO entregado en la conversación. No lo reemplazan: cumple ambos.

## A. RECURSOS VISUALES

En `01_Recursos_Visuales/` están las imágenes reales compartidas por el usuario. Revísalas todas antes de diseñar el catálogo y la experiencia visual. Incluyen logo, servicios y paquetes, prelavado, limpieza de motor, encerado, lavado de chasis, limpieza de alfombras, limpieza e hidratación de cuero y plásticos, y material promocional.

Usa cada imagen en el servicio correspondiente. No confundas servicios, no inventes características ni precios a partir de una imagen y no alteres el logo. Mantén una identidad coherente: negro, azul eléctrico, blanco y acentos amarillos cuando correspondan. Optimiza copias para web sin modificar los originales. Usa rutas válidas, texto alternativo accesible y carga diferida cuando corresponda.

`02_Referencias_Tecnicas/` contiene una captura de configuración Firebase. Trátala como referencia confidencial: no la muestres en el sitio, no la publiques ni la subas a GitHub. Inspecciona primero el proyecto y su configuración actual; no reemplaces una configuración funcional sin verificarla.

## B. CALIDAD PARA USO REAL

Reitero: queremos un sistema ideal para el uso diario real, completo, confiable y fácil de utilizar por clientes y comerciantes. No buscamos una demo, maqueta ni pantallas de muestra. No entregues algo solo porque compila o se ve bien.

No hay prisa. Dedica el tiempo necesario a analizar, implementar, probar, corregir y volver a probar. Anticipa problemas reales: reservas simultáneas, retrasos, clientes que no llegan, cambios de servicio, servicios adicionales, diferencias de precio, daños preexistentes, fotografías fallidas, empleados que olvidan pasos, cobros duplicados, pagos parciales, cancelaciones, desconexiones, pérdida de sesión, errores de caja, datos incompletos y accesos indebidos.

Cada operación crítica debe ser segura, consistente y recuperable. Usa transacciones y validaciones del lado servidor donde corresponda, idempotencia, auditoría de cambios y manejo claro de errores. No inventes resultados de pruebas. No declares producción lista si no se ha probado. Ejecuta pruebas destructivas solo en emuladores o entornos aislados.

No dejes botones sin acción, datos ficticios, módulos desconectados ni funcionalidades simuladas. No afirmes que una acción ocurrió si no se ejecutó. Si algo depende de credenciales, proveedor externo o decisión comercial, documenta el requisito y deja claro qué falta.

## C. MANUAL COMPLETO EN PDF — ENTREGA OBLIGATORIA

Además del sistema, DEBES GENERAR UN ARCHIVO PDF REAL con un manual completo, profesional y en español para el uso y administración de TETTO'S CAR WASH 2.0.

Nombre: `MANUAL_COMPLETO_TETTOS_CAR_WASH_2.0.pdf`.

Genera el manual DESPUÉS de implementar y verificar las funcionalidades. Debe describir el sistema que realmente existe en el código. No redactes un manual genérico anticipadamente. No omitas funciones, pantallas, permisos, restricciones ni procesos.

Incluye como mínimo:
1. Portada, versión, fecha y alcance.
2. Índice completo y numeración de páginas.
3. Descripción del sistema y todos sus módulos.
4. Requisitos de acceso y dispositivos compatibles.
5. Inicio y cierre de sesión.
6. Interfaz y navegación.
7. Catálogo: crear, editar, activar/desactivar servicios, imágenes, precios, duración, paquetes y promociones.
8. Guía completa del cliente: registro, vehículos, selección de servicios, cotización, reserva, disponibilidad, seguimiento, historial y evaluaciones.
9. Recepción: solicitudes, aprobación/rechazo, reprogramación, llegada, inspección y orden de trabajo.
10. Operación de los cuatro espacios: disponibilidad, ocupación, estados y liberación.
11. Órdenes de trabajo: servicios adicionales, fotografías antes/después, responsables, observaciones, revisión final y entrega.
12. Gestión de clientes y vehículos.
13. Pagos: métodos habilitados, cobros parciales, saldos, descuentos, comprobantes y correcciones autorizadas.
14. Caja: apertura, ingresos, egresos, cierre, arqueo, diferencias e historial.
15. Dashboard, reportes e interpretación de indicadores.
16. Promociones, cupones, paquetes y clientes frecuentes.
17. Notificaciones y WhatsApp, indicando qué integraciones están activas.
18. Usuarios, roles y permisos: Administrador, Recepción, Operador, Caja y Cliente, con matriz real de permisos.
19. Configuración: capacidad, horario, zona horaria, moneda y parámetros editables.
20. Historial y auditoría.
21. Seguridad, privacidad y protección de fotografías/datos.
22. Procedimientos ante errores: internet caído, pago interrumpido, reserva duplicada, fotografía que no carga, orden bloqueada, sesión expirada y otros escenarios probados.
23. Preguntas frecuentes y solución de problemas paso a paso.
24. Copias de seguridad y recuperación.
25. Glosario de estados y términos.
26. Anexos: flujos, tablas de estados, matriz de permisos y lista de funciones disponibles.

### Calidad del PDF
- Explica cada función paso a paso: dónde entrar, qué botón usar, qué datos ingresar, resultado esperado y restricciones.
- Incluye capturas reales del sistema terminado cuando ayuden. Nunca uses pantallas inventadas.
- Usa ejemplos realistas sin exponer datos personales reales.
- Distingue funciones disponibles, configurables y pendientes de integraciones externas.
- No afirmes que WhatsApp, push, pagos en línea u otras integraciones están activas si no lo están.
- Español claro, buena ortografía, tablas, encabezados, pies de página y numeración.
- Diseño profesional y legible en móvil y computadora, con tabla de contenido.
- Comprueba que el PDF abra correctamente, sin páginas faltantes, texto cortado, imágenes rotas ni secciones vacías.
- Verifica que el manual coincida con la versión final.
- Guarda el PDF en `documentacion/` y conserva también el archivo fuente editable.

## D. VALIDACIÓN MANUAL-SISTEMA

Antes de entregar: compara cada sección con la función implementada; prueba los pasos en la interfaz real; corrige instrucciones incorrectas; confirma que no falte ningún módulo; revisa el PDF completo; registra versión y fecha.

## E. INFORME FINAL

Entrega un informe con módulos implementados, funciones verificadas, pruebas ejecutadas y resultados, errores encontrados y corregidos, pruebas no ejecutadas y motivos, limitaciones/dependencias pendientes, estado de seguridad y despliegue, ubicación exacta del PDF y fuente editable, e instrucciones de ejecución y mantenimiento.

La calidad se demuestra con evidencia. Si existe una falla crítica o alta pendiente, no declares el proyecto terminado.

**OBJETIVO FINAL: un sistema TETTO'S CAR WASH 2.0 confiable para operación diaria real y un manual PDF exhaustivo que permita entender y utilizar todas sus funciones sin dejar nada importante fuera.**

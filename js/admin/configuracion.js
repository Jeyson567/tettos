import { exigirPersonal, configuracion, ejecutar, ctx, toast, datosFormulario } from "../sesion.js";
import * as op from "../operaciones.js";

if (!await exigirPersonal("config.editar")) throw new Error("redirigido");
const c = configuracion();
const formulario = document.querySelector("form");
formulario.nombre.value = c.nombre;
formulario.direccion.value = c.direccion;
formulario.telefono.value = c.telefono;
formulario.whatsapp.value = c.whatsapp;
formulario.capacidad.value = c.capacidadSimultanea;
formulario.apertura.value = c.horaApertura;
formulario.cierre.value = c.horaCierre;
formulario.frecuente.value = c.visitasParaFrecuente;
formulario.recordatorio.value = c.diasRecordatorio;
formulario.resena.value = c.googleMapsResena || "";
formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(formulario);
  const resultado = await ejecutar((tx) => op.guardarConfiguracion(tx, { ...ctx(), config: { ...c, nombre: datos.nombre, direccion: datos.direccion, telefono: datos.telefono, whatsapp: datos.whatsapp, capacidadSimultanea: Number(datos.capacidad), horaApertura: datos.apertura, horaCierre: datos.cierre, visitasParaFrecuente: Number(datos.frecuente), diasRecordatorio: Number(datos.recordatorio), googleMapsResena: datos.resena, diasAbiertos: c.diasAbiertos || [0, 1, 2, 3, 4, 5, 6] } }));
  if (!resultado.ok) toast(resultado.mensaje, "error");
  else toast("Configuración guardada");
});

import { preparar, createUserWithEmailAndPassword, auth, sesion, leer, guardarDoc, toast, mensajeAuth, datosFormulario } from "../sesion.js";

await preparar();
if (sesion.usuario) location.replace("mi-cuenta.html");
document.querySelector("form").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(evento.target);
  const boton = evento.target.querySelector("button");
  boton.disabled = true;
  try {
    const cred = await createUserWithEmailAndPassword(auth, datos.email.trim(), datos.password);
    await guardarDoc(`usuarios/${cred.user.uid}`, {
      nombre: datos.nombre.trim(),
      email: cred.user.email,
      telefono: datos.telefono || "",
      role: "cliente",
      activo: true,
      serviciosEntregados: 0,
      creadoEn: new Date().toISOString(),
    });
    sesion.usuario = cred.user;
    sesion.perfil = await leer(`usuarios/${cred.user.uid}`);
    location.href = "mi-cuenta.html";
  } catch (error) {
    toast(mensajeAuth(error), "error");
    boton.disabled = false;
  }
});

import { preparar, signInWithEmailAndPassword, auth, sesion, leer, toast, mensajeAuth, siguienteTrasEntrar, datosFormulario, usarEmulador } from "../sesion.js";

await preparar();
if (sesion.usuario && sesion.perfil) location.replace(siguienteTrasEntrar());
if (usarEmulador) document.querySelector("#practica").hidden = false;
document.querySelector("form").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(evento.target);
  const boton = evento.target.querySelector("button");
  boton.disabled = true;
  try {
    const cred = await signInWithEmailAndPassword(auth, datos.email.trim(), datos.password);
    sesion.usuario = cred.user;
    sesion.perfil = await leer(`usuarios/${cred.user.uid}`);
    location.href = siguienteTrasEntrar();
  } catch (error) {
    toast(mensajeAuth(error), "error");
    boton.disabled = false;
  }
});

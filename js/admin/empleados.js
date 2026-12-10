import { initializeApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, signOut, connectAuthEmulator } from "firebase/auth";
import { exigirPersonal, lista, guardarDoc, esc, toast, datosFormulario, firebaseConfig, usarEmulador } from "../sesion.js";
import { ROLES } from "../domain.js";

if (!await exigirPersonal("personal.editar")) throw new Error("redirigido");
document.querySelector("[name=role]").innerHTML = ROLES.filter((r) => r !== "cliente").map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join("");
const personas = (await lista("usuarios")).filter((p) => p.role !== "cliente");
document.querySelector("#lista").innerHTML = personas.length
  ? `<table><tr><th>Nombre</th><th>Puesto</th><th>Estado</th></tr>${personas.map((p) => `<tr><td>${esc(p.nombre)}</td><td>${esc(p.role)}</td><td>${p.activo === false ? "Inactivo" : "Activo"}</td></tr>`).join("")}</table>`
  : `<p class="vacio">No hay empleados registrados.</p>`;
document.querySelector("form").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const datos = datosFormulario(evento.target);
  const secundaria = initializeApp(firebaseConfig, `alta-${Date.now()}`);
  const auth2 = getAuth(secundaria);
  if (usarEmulador) connectAuthEmulator(auth2, "http://127.0.0.1:9099", { disableWarnings: true });
  try {
    const cred = await createUserWithEmailAndPassword(auth2, datos.email.trim(), datos.password);
    await guardarDoc(`usuarios/${cred.user.uid}`, { nombre: datos.nombre.trim(), email: cred.user.email, role: datos.role, activo: true, serviciosEntregados: 0, creadoEn: new Date().toISOString() });
    await signOut(auth2);
    toast("Empleado creado");
    location.reload();
  } catch (error) {
    toast(error.message, "error");
  }
});

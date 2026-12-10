import { exigirPersonal, sesion, rol } from "../sesion.js";

if (!await exigirPersonal()) throw new Error("redirigido");
document.querySelector("#quien").textContent = `${sesion.perfil?.nombre || "Personal"} · ${rol()}`;

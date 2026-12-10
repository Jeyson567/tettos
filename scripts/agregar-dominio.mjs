import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const raiz = "C:/Users/tubom/AppData/Roaming/npm/node_modules/firebase-tools/lib";
const { getGlobalDefaultAccount } = require(`${raiz}/auth.js`);
const { setRefreshToken } = require(`${raiz}/apiv2.js`);
const { getAuthDomains, updateAuthDomains } = require(`${raiz}/gcp/auth.js`);
const cuenta = getGlobalDefaultAccount();
if (!cuenta?.tokens?.refresh_token) throw new Error("La CLI de Firebase no tiene una sesión.");
setRefreshToken(cuenta.tokens.refresh_token);
console.log("cuenta", cuenta.user?.email || "sin correo");

const proyecto = "tettos-carwash";
const dominio = "jeyson567.github.io";
const actuales = await getAuthDomains(proyecto);
console.log("antes", actuales.join(","));
if (!actuales.includes(dominio)) {
  const siguientes = await updateAuthDomains(proyecto, [...actuales, dominio]);
  console.log("despues", siguientes.join(","));
} else {
  console.log("ya estaba");
}

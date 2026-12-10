import { exigirPersonal, permitido, lista, leer, ejecutar, ctx, esc, toast, dinero, centavos, datosFormulario, subirImagen, hoy, configuracion } from "../sesion.js";
import { etiquetaEstado, puedeTransicionar, numeroOrden } from "../domain.js";
import * as op from "../operaciones.js";

if (!await exigirPersonal()) throw new Error("redirigido");
const id = new URLSearchParams(location.search).get("id");
const zona = document.querySelector("#lista");

if (!id) {
  const activas = await lista("ordenes", [["estado", "in", ["recibida", "en_inspeccion", "en_proceso", "en_revision_final", "listo_para_entregar"]]]);
  zona.innerHTML = `<p><a href="ordenes.html?nuevo=1">Ingreso sin reserva</a></p>` + (activas.length
    ? `<table><tr><th>Orden</th><th>Cliente</th><th>Estado</th><th>Saldo</th></tr>${activas.map((o) => `<tr><td><a href="ordenes.html?id=${esc(o.id)}">${esc(numeroOrden(o.numero))}</a></td><td>${esc(o.clienteNombre)}</td><td>${esc(etiquetaEstado(o.estado))}</td><td>${dinero(o.saldoCentavos)}</td></tr>`).join("")}</table>`
    : `<p class="vacio">No hay vehículos en proceso.</p>`);
  if (location.search.includes("nuevo=1") && permitido("orden.recibir")) {
    const clientes = (await lista("usuarios")).filter((u) => u.role === "cliente");
    const autos = await lista("vehiculos");
    const servicios = await lista("servicios", [["activo", "==", true]]);
    zona.insertAdjacentHTML("beforeend", `<form class="tarjeta" id="ingreso"><h2>Ingreso sin reserva</h2><label class="campo"><span>Cliente</span><select name="clienteUid">${clientes.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join("")}</select></label><label class="campo"><span>Vehículo</span><select name="vehiculoId">${autos.map((v) => `<option value="${esc(v.id)}">${esc(v.marca)} ${esc(v.modelo)}</option>`).join("")}</select></label>${servicios.map((s) => `<label class="check"><input type="checkbox" name="servicio" value="${esc(s.id)}">${esc(s.nombre)}</label>`).join("")}<label class="campo"><span>Hora de hoy</span><input name="hora" value="12:00" required></label><button class="btn">Recibir ahora</button></form>`);
    document.querySelector("#ingreso").addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const datos = datosFormulario(evento.target);
      const resultado = await ejecutar((tx) => op.ingresarSinReserva(tx, { ...ctx(), clienteUid: datos.clienteUid, vehiculoId: datos.vehiculoId, servicioIds: [...evento.target.querySelectorAll("input:checked")].map((n) => n.value), fecha: hoy(), hora: datos.hora }));
      if (!resultado.ok) toast(resultado.mensaje, "error");
      else location.href = `ordenes.html?id=${resultado.orden.id}`;
    });
  }
} else {
  const item = await leer(`ordenes/${id}`);
  if (!item) {
    zona.innerHTML = `<p class="vacio">No existe la orden.</p>`;
  } else {
    const fotos = await lista("evidencias", [["ordenId", "==", id]]);
    const destinos = ["en_inspeccion", "en_proceso", "en_revision_final", "listo_para_entregar", "entregado", "cancelada"].filter((destino) => puedeTransicionar(item, destino, ctx().rol) && (destino !== "entregado" || item.estadoPago === "pagado" || item.estadoPago === "sin_cargo" || (ctx().rol === "administrador" && item.entregaSinPagoAutorizada === true)));
    zona.innerHTML = `<article class="tarjeta"><h1>${esc(numeroOrden(item.numero))}</h1><p>${esc(item.clienteNombre)} · ${esc(item.vehiculoResumen)}</p><p class="estado">${esc(etiquetaEstado(item.estado))}</p><p>Total ${dinero(item.totalCentavos)} · Pagado ${dinero(item.totalPagadoCentavos)} · Saldo ${dinero(item.saldoCentavos)}</p><ul>${(item.servicios || []).map((s) => `<li>${esc(s.nombre)} · ${dinero(s.precioCentavos)}</li>`).join("")}</ul>${item.inspeccion ? `<p>Inspección: rayones ${esc(item.inspeccion.rayones)} · golpes ${esc(item.inspeccion.golpes)} · objetos ${esc(item.inspeccion.objetos)}</p>` : ""}<div class="fila" id="estados">${destinos.map((d) => `<button class="btn ${d === "cancelada" ? "peligro" : ""}" data-destino="${d}">${d === "cancelada" ? "Cancelar" : esc(etiquetaEstado(d))}</button>`).join("")}</div>${["recibida", "en_inspeccion"].includes(item.estado) && permitido("orden.inspeccion") ? `<form id="inspeccion"><h2>Inspección</h2><label class="campo"><span>Rayones</span><textarea name="rayones"></textarea></label><label class="campo"><span>Golpes</span><textarea name="golpes"></textarea></label><label class="campo"><span>Daños</span><textarea name="danos"></textarea></label><label class="campo"><span>Objetos</span><textarea name="objetos"></textarea></label><label class="campo"><span>Condición</span><select name="condicionGeneral"><option value="buena">Buena</option><option value="regular">Regular</option><option value="deteriorada">Deteriorada</option></select></label><label class="campo"><span>Observación del cliente</span><textarea name="observacionesCliente"></textarea></label><button class="btn">Guardar inspección</button></form>` : ""}${permitido("pagos.registrar") && item.saldoCentavos > 0 ? `<form id="cobro"><h2>Cobrar ${dinero(item.saldoCentavos)}</h2><label class="campo"><span>Monto</span><input name="monto" type="number" min="0.01" step="0.01" value="${(item.saldoCentavos / 100).toFixed(2)}"></label><label class="campo"><span>Método</span><select name="metodo">${(configuracion().metodosPago || []).filter((m) => m.activo).map((m) => `<option value="${esc(m.id)}">${esc(m.nombre)}</option>`).join("")}</select></label><button class="btn ok">Registrar pago</button></form>` : ""}<h2>Fotografías</h2><div>${fotos.map((f) => `<figure><img src="${esc(f.url || "")}" alt="${esc(f.tipo)}"><figcaption>${esc(f.tipo)}</figcaption></figure>`).join("") || `<p class="vacio">Sin fotografías.</p>`}</div>${permitido("orden.operar") && !["entregado", "cancelada"].includes(item.estado) ? `<form id="foto"><label class="campo"><span>Tipo</span><select name="tipo"><option value="antes">Antes</option><option value="durante">Durante</option><option value="despues">Después</option><option value="inspeccion">Inspección</option></select></label><label class="campo"><span>Imagen</span><input name="archivo" type="file" accept="image/*" required></label><button class="btn">Subir</button></form>` : ""}<p><a href="ordenes.html">Volver</a></p></article>`;
    document.querySelector("#estados").addEventListener("click", async (evento) => {
      const boton = evento.target.closest("[data-destino]");
      if (!boton) return;
      let motivo = "";
      if (boton.dataset.destino === "cancelada") {
        motivo = prompt("Motivo de la cancelación") || "";
        if (!motivo) return;
      }
      const resultado = await ejecutar((tx) => op.cambiarEstadoOrden(tx, { ...ctx(), ordenId: id, destino: boton.dataset.destino, motivo }));
      if (!resultado.ok) toast(resultado.mensaje, "error");
      else location.reload();
    });
    document.querySelector("#inspeccion")?.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const resultado = await ejecutar((tx) => op.guardarInspeccion(tx, { ...ctx(), ordenId: id, datos: datosFormulario(evento.target) }));
      if (!resultado.ok) toast(resultado.mensaje, "error");
      else location.reload();
    });
    document.querySelector("#cobro")?.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const datos = datosFormulario(evento.target);
      const resultado = await ejecutar((tx) => op.registrarPago(tx, { ...ctx(), ordenId: id, idempotencyKey: crypto.randomUUID(), montoCentavos: centavos(datos.monto), metodo: datos.metodo }));
      if (!resultado.ok) toast(resultado.mensaje, "error");
      else location.reload();
    });
    document.querySelector("#foto")?.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const datos = datosFormulario(evento.target);
      try {
        const subida = await subirImagen(`ordenes/${id}/${crypto.randomUUID()}.jpg`, evento.target.archivo.files[0]);
        const resultado = await ejecutar((tx) => op.registrarEvidencia(tx, { ...ctx(), ordenId: id, tipo: datos.tipo, ruta: subida.ruta, url: subida.url }));
        if (!resultado.ok) toast(resultado.mensaje, "error");
        else location.reload();
      } catch (error) {
        toast(error.message, "error");
      }
    });
  }
}

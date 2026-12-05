import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { LimiteErrores } from "../../src/componentes/LimiteErrores.jsx";
import { FilaDato } from "../../src/componentes/Comunes.jsx";
import { DetalleDiaCuerpo } from "../../src/componentes/DetalleDiaCuerpo.jsx";
import { buildHistory } from "../../src/utilidades.js";
import { SeccionR } from "../../src/pantallas/ReportesExtra.jsx";

/* Pantallas de Análisis y reportes: secciones plegables, ancho de las filas y red de seguridad por pestaña. */
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let fallas = 0; const ok = (c, t) => { if (!c) fallas++; console.log(`${c ? "✔" : "✘"} ${t}`); };
const esperar = (ms = 0) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const cont = document.createElement("div"); document.body.appendChild(cont); const root = createRoot(cont);
const pintar = (el) => act(async () => { root.render(el); });
const txt = () => document.body.textContent;
const click = (el) => act(async () => { el.click(); });

/* SeccionR: cerrada al entrar, con resumen visible; se abre y se cierra con un toque */
await pintar(<SeccionR titulo="VENTAS POR DÍA" resumen="7 días · $321.500" nota="Toca un día para ver su detalle."><div>contenido de prueba</div></SeccionR>);
const cabeza = () => document.querySelector("button[aria-expanded]");
ok(cabeza().getAttribute("aria-expanded") === "false", "Sección: entra cerrada");
ok(txt().includes("VENTAS POR DÍA") && txt().includes("7 días · $321.500"), "Sección: cerrada muestra el título y el resumen");
await click(cabeza()); await esperar(30);
ok(cabeza().getAttribute("aria-expanded") === "true" && txt().includes("contenido de prueba") && txt().includes("Toca un día para ver su detalle."), "Sección: al tocarla se abre y muestra la ayuda y el contenido");
await click(cabeza()); await esperar(30);
ok(cabeza().getAttribute("aria-expanded") === "false", "Sección: otro toque la cierra");
await pintar(<SeccionR key="otra" inicialAbierto titulo="TOP 5 PRODUCTOS"><div>x</div></SeccionR>);
ok(cabeza().getAttribute("aria-expanded") === "true", "Sección: con inicialAbierto entra abierta");

/* Fila de datos: ancho máximo para que el valor quede cerca del nombre en pantallas anchas */
await pintar(<FilaDato nombre="Café" detalle="3 vendidos" valor="$12.000" />);
ok(cont.firstChild.style.maxWidth === "640px", "Fila de datos: ancho máximo 640 px");

/* Error Boundary compacto: si una pestaña falla, solo ella muestra el aviso */
function Bomba() { throw new Error("boom de prueba"); }
const silenciar = console.error; console.error = () => {};
await pintar(<div><div id="cabecera">Cabecera</div><LimiteErrores compacto origen="analisis:costos" texto="esta pestaña"><Bomba /></LimiteErrores></div>);
console.error = silenciar;
ok(txt().includes("No se pudo mostrar esta pestaña") && txt().includes("Cabecera") && !txt().includes("Algo salió mal en esta pantalla"), "Pestaña rota: aviso solo en la pestaña (lo demás sigue visible)");
ok(!!document.querySelector("[role=alert]") && [...document.querySelectorAll("button")].some((b) => b.textContent === "Intentar de nuevo"), "Pestaña rota: el aviso es accesible y ofrece «Intentar de nuevo»");
let sano = false;
function Hijo() { if (!sano) throw new Error("boom"); return <div>Costos recuperado</div>; }
console.error = () => {};
await pintar(<LimiteErrores compacto key="a"><Hijo /></LimiteErrores>);
sano = true;
await click([...document.querySelectorAll("button")].find((b) => b.textContent === "Intentar de nuevo"));
console.error = silenciar;
ok(txt().includes("Costos recuperado"), "Pestaña rota: «Intentar de nuevo» la recupera cuando el problema ya no está");

/* Detalle del día compartido (Análisis y Caja → Historial): métodos, cuentas, filtro de descuentos y productos */
{
  const t0 = new Date(2026, 10, 20, 15, 0).getTime();
  const cuentasP = [
    { id: "c1", estado: "pagada", mesa: 1, mesero: "Ana", pagadaTs: t0, total: 20000, subtotal: 20000, pagos: [{ id: "p1", metodoPago: "efectivo", monto: 20000, ts: t0 }] },
    { id: "c2", estado: "pagada", mesa: 2, mesero: "Luis", pagadaTs: t0 + 60000, total: 9000, subtotal: 10000, descuento: { pct: 10, monto: 1000 }, pagos: [{ id: "p2", metodoPago: "efectivo", monto: 9000, ts: t0 + 60000 }] },
  ];
  const { days } = buildHistory(cuentasP, []);
  const d = Object.values(days)[0];
  ok(!!d, "Detalle del día: buildHistory arma el día de prueba");
  if (d) {
    await pintar(<DetalleDiaCuerpo d={d} cuentas={cuentasP} orders={[]} mesas={[]} usuarioActual={{ roles: ["admin"] }} />);
    ok(txt().includes("CUENTAS COBRADAS ESE DÍA · 2") && txt().includes("PRODUCTOS VENDIDOS · 0"), "Detalle del día: muestra las cuentas y los productos");
    ok(document.querySelectorAll("button[aria-expanded]")[0].getAttribute("aria-expanded") === "true", "Detalle del día: «Cuentas cobradas» entra abierto");
    await click([...document.querySelectorAll("button")].find((b) => b.textContent.includes("Solo con descuento")));
    ok(txt().includes("1 CON DESCUENTO"), "Detalle del día: el filtro deja solo la cuenta con descuento");
    await pintar(<DetalleDiaCuerpo key="inicial" d={d} cuentas={cuentasP} orders={[]} mesas={[]} usuarioActual={null} soloDescuentoInicial />);
    ok(txt().includes("1 CON DESCUENTO"), "Detalle del día: puede entrar con el filtro de descuentos ya puesto");
  }
}

console.log(fallas ? `\n✘ ${fallas} fallas` : "\nTodo bien en el humo de Análisis");
process.exit(fallas ? 1 : 0);

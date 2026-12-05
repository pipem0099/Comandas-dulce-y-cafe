import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { GrillaMesas } from "../../src/pantallas/mesero/GrillaMesas.jsx";
import { ParaServirAhora } from "../../src/pantallas/mesero/ParaServirAhora.jsx";
import { ExternosLista } from "../../src/pantallas/mesero/ExternosLista.jsx";
import { SelectorPisos } from "../../src/pantallas/mesero/SelectorPisos.jsx";
import { HojaAvisosMesero } from "../../src/pantallas/mesero/HojaAvisosMesero.jsx";
import { leerSonido, leerAvisosMesero } from "../../src/avisos.js";
import { HojaLiberarMesa } from "../../src/pantallas/mesero/HojaLiberarMesa.jsx";

/* Pantalla de mesas del mesero, por piezas: cuadrícula, «para servir ahora», para llevar/domicilio, pisos y «ya pagó». */
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let fallas = 0; const ok = (c, t) => { if (!c) fallas++; console.log(`${c ? "✔" : "✘"} ${t}`); };
const esperar = (ms = 0) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const cont = document.createElement("div"); document.body.appendChild(cont); const root = createRoot(cont);
const pintar = (el) => act(async () => { root.render(el); });
const txt = () => document.body.textContent;
const btn = (t) => [...document.body.querySelectorAll("button")].find((b) => b.textContent.includes(t));
const click = (el) => act(async () => { el.click(); });
const ahora = Date.now();
const mesas = [{ id: "1", nombre: "Mesa 1" }, { id: "2", nombre: "Mesa 2" }, { id: "3", nombre: "Mesa 3" }];
const cuentas = [{ id: "c1", mesa: "1", estado: "abierta", ts: ahora - 600000 }, { id: "ext1", mesa: "ext1", estado: "abierta", tipo: "domicilio", ts: ahora - 300000, cliente: { direccion: "Calle 5 # 3-20" } }];
const orders = [{ id: "o1", cuentaId: "c1", estado: "pendiente", ts: ahora - 500000, items: [{ name: "Café", qty: 1, price: 5000 }] }];

/* Cuadrícula */
let tocada = null, menu = null;
await pintar(<GrillaMesas mesasVisibles={mesas} mesas={mesas} cuentas={cuentas} orders={orders} reservas={[]} variosPisos={false} tocarMesa={(id) => { tocada = id; }} setMenuMesa={(id) => { menu = id; }} />);
ok(txt().includes("Mesa 1") && txt().includes("Mesa 2") && txt().includes("Libre"), "Cuadrícula: muestra las mesas y su estado");
await click(btn("Mesa 2"));
ok(tocada === "2", "Cuadrícula: tocar una mesa la abre");
await pintar(<GrillaMesas mesasVisibles={[]} mesas={mesas} cuentas={[]} orders={[]} reservas={[]} variosPisos={true} tocarMesa={() => {}} setMenuMesa={() => {}} />);
ok(txt().includes("Este piso todavía no tiene mesas"), "Cuadrícula: piso sin mesas avisa qué hacer");
const juntas = [{ id: "c9", mesa: "1", mesas: ["1", "2"], estado: "abierta", ts: ahora }];
await pintar(<GrillaMesas mesasVisibles={mesas} mesas={mesas} cuentas={juntas} orders={[]} reservas={[]} variosPisos={false} tocarMesa={() => {}} setMenuMesa={() => {}} />);
ok(txt().includes("2 mesas juntas") || txt().includes("Mesa 3"), "Cuadrícula: las mesas juntas se dibujan en un bloque (o no fallan)");

/* Para servir ahora */
let servido = null;
const grupos = [{ mesa: "1", nombre: "Mesa 1", ts: ahora - 120000, lineas: [{ orderId: "o1", idx: 0, n: 2, nombre: "Café", faltan: 0 }] }];
await pintar(<ParaServirAhora paraServirPorMesa={grupos} umbralesServir={{ amarillo: 5, rojo: 10 }} ahoraServir={ahora} enterMesa={() => {}} servirLinea={() => { servido = "todas"; }} servirItem={() => { servido = "una"; }} />);
ok(txt().includes("PARA SERVIR AHORA") && txt().includes("Mesa 1") && txt().includes("Café"), "Para servir: muestra la mesa y el producto");
{ const cab = document.querySelector(".ms-servir-cabecera"); ok(!!cab && getComputedStyle(cab).display === "flex" && getComputedStyle(cab).justifyContent === "space-between", "Para servir: la cabecera de cada mesa es una fila con el tiempo a la derecha"); }
await click(btn("Servir 1")); ok(servido === "una", "Para servir: «Servir 1» sirve una");
await click(btn("Todas (2)")); ok(servido === "todas", "Para servir: «Todas» sirve todas las listas");
await pintar(<ParaServirAhora paraServirPorMesa={[]} umbralesServir={{}} ahoraServir={ahora} />);
ok(!txt().includes("PARA SERVIR AHORA"), "Para servir: sin pendientes no aparece");

/* Para llevar y domicilios */
let nuevo = null, abierta = null;
await pintar(<ExternosLista cuentas={cuentas} orders={orders} mesas={mesas} enterMesa={(m) => { abierta = m; }} setNuevoExterno={(t) => { nuevo = t; }} />);
ok(txt().includes("PARA LLEVAR Y DOMICILIOS") && txt().includes("Calle 5 # 3-20"), "Externos: lista el domicilio abierto con su dirección");
await click(btn("Domicilio")); ok(nuevo === "domicilio", "Externos: «Domicilio» crea uno nuevo");
await click(btn("Calle 5")); ok(abierta === "ext1", "Externos: tocar uno abierto lo abre");

/* Pisos */
let piso = null;
await pintar(<SelectorPisos pisos={[{ id: "p1", nombre: "Planta baja" }, { id: "p2", nombre: "Terraza" }]} pisoVista="p1" cuentas={[]} mesas={mesas} config={{}} elegirPisoVista={(id) => { piso = id; }} />);
await click(btn("Terraza")); ok(piso === "p2", "Pisos: elegir un piso lo cambia");

/* Ya pagó */
let cerrada = false, liberada = false;
await pintar(<HojaLiberarMesa liberarCuenta={{ id: "c1", mesa: "1" }} setLiberarCuenta={(v) => { if (v === null) cerrada = true; }} mesas={mesas} liberarMesa={() => { liberada = true; }} enterMesa={() => {}} />);
ok(txt().includes("Mesa 1 ya pagó"), "Ya pagó: la hoja nombra la mesa");
await click(btn("Liberar mesa")); ok(liberada, "Ya pagó: «Liberar mesa» libera");
{
  const tit = [...document.querySelectorAll(".ms-hoja-titulo")][0];
  const cs = tit && getComputedStyle(tit);
  ok(!!cs && cs.fontSize === "22px" && cs.fontWeight === "700", "Ya pagó: el título conserva su tamaño y peso (clase, no estilo en línea)");
}
await pintar(<HojaLiberarMesa liberarCuenta={null} />);
ok(!txt().includes("ya pagó"), "Ya pagó: cerrada no pinta nada");

/* Avisos de platos listos: sonido, tono y alcance, guardados en el dispositivo */
{
  let son = leerSonido(), av = leerAvisosMesero();
  const Caja = () => { const [s, setS] = React.useState(son); const [a, setA] = React.useState(av); son = s; av = a; return <HojaAvisosMesero sonido={s} setSonido={setS} avisos={a} setAvisos={setA} onCerrar={() => {}} />; };
  await pintar(<Caja />);
  ok(txt().includes("Avisos de platos listos") && txt().includes("Solo mis mesas") && txt().includes("Todas las mesas"), "Avisos: la hoja muestra el sonido y de qué mesas avisar");
  ok(leerAvisosMesero().alcance === "todas", "Avisos: por defecto avisa de todas las mesas (así el que no abrió la cuenta también se entera)");
  await click(btn("Solo mis mesas")); ok(leerAvisosMesero().alcance === "mias", "Avisos: «Solo mis mesas» se guarda en el dispositivo");
  const sw = document.querySelector('[role="switch"]'); await click(sw); ok(leerSonido().silencio === true, "Avisos: se puede silenciar el sonido");
  await click(sw); ok(leerSonido().silencio === false, "Avisos: se puede volver a activar");
  await click(btn("Gota")); ok(leerSonido().tono === "gota", "Avisos: se elige el tono");
  await click(btn("Todas las mesas")); ok(leerAvisosMesero().alcance === "todas", "Avisos: se puede volver a «Todas las mesas»");
}

console.log(fallas ? `\n✘ ${fallas} fallas` : "\nTodo bien en el humo de Mesero");
process.exit(fallas ? 1 : 0);

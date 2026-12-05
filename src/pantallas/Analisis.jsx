import React, { useState, useEffect, useMemo } from "react";
import { perezoso } from "../cargaDiferida.js";
import { useAhora } from "../useAhora.js";
import { CabeceraAdmin } from "../componentes/CabeceraAdmin.jsx";
import { FilaTabs } from "../componentes/Comunes.jsx";
import { LimiteErrores } from "../componentes/LimiteErrores.jsx";
import { InfoTip } from "../componentes/InfoTip.jsx";
import { Interruptor } from "../componentes/FilasIos.jsx";
import { Plegable } from "../componentes/Comunes.jsx";
import { Minus, Plus } from "lucide-react";
import { Transicion, NumeroAnimado } from "../movimiento.jsx";
import { horaReloj, rangoHoras, horasDesdeApertura } from "../horas.js";
import { styles } from "../estilos.js";
import { money } from "../logica.js";
import { dateTimeLabel } from "../utilidades.js";
import { BitacoraControl } from "./BitacoraControl.jsx";
import {
  DIA, DIAS_SEMANA, prepararVentas, rangosComparables, resumenPeriodo, comparar, descomponerVenta, rentabilidad, productosMuertos,
  metricasEmpleados, planificacionSemanal, comprasSugeridas, sugerirPlantillaCostos, precioSugerido,
} from "../analitica.js";

/* ---------------- Análisis y control (solo administración) ----------------
 * Esta pantalla solo DIBUJA: todos los cálculos viven en src/analitica.js (y tienen pruebas: npm run analitica:probar). */

const C = {
  texto: "var(--c-242019-t)", suave: "var(--c-8a8272-t)", medio: "var(--c-5c5648-t)", rojo: "var(--c-c1442d-t)",
  verde: "var(--pago-ok)", oro: "var(--c-b98a2e-t)", fondo: "var(--c-fffdf8-b)", borde: "var(--c-e4dfce-o)", suaveBg: "var(--c-ede7d8-b)",
};
/* `caja` y `titulo` siguen aquí solo para <Plegable>, que los recibe como estilo; el resto de la pantalla usa las clases .an-* de index.css. */
const caja = { background: C.fondo, border: `1px solid ${C.borde}`, borderRadius: 14, padding: 14, marginBottom: 12 };
const titulo = { fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, letterSpacing: 1.2, color: "#9BA4B0", fontWeight: 700, margin: "16px 0 8px", textTransform: "uppercase" };
const entrada = { width: 70, padding: "8px 10px", borderRadius: 10, border: `1px solid ${C.borde}`, background: C.fondo, color: C.texto, fontSize: 14, textAlign: "right" };
const firmado = (v) => `${v >= 0 ? "+" : "−"}${money(Math.abs(v))}`;

function Tabs({ valor, onChange, opciones }) {
  return (
    <FilaTabs style={{ ...styles.cajaTabSwitch, padding: "0 0 12px" }}>
      {opciones.map(([k, t]) => (
        <button key={k} style={{ ...styles.cajaTabBtn, ...(valor === k ? styles.cajaTabBtnActive : {}) }} aria-current={valor === k ? "true" : undefined} onClick={() => onChange(k)}>{t}</button>
      ))}
    </FilaTabs>
  );
}
function Linea({ a, b, sub, color, fuerte, onClick }) {
  return (
    <div role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined} onClick={onClick} onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined} style={{ ...(onClick ? { cursor: "pointer" } : {}), display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, padding: "8px 0", fontSize: 13.5, color: C.medio }}>
      <span style={{ flex: 1, minWidth: 0 }}>{a}</span>
      <span style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2, textAlign: "right" }}>
        <span style={{ color: color || C.texto, fontWeight: fuerte ? 800 : 600, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{b}</span>
        {sub ? <span style={{ fontSize: 12, color: C.suave, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{sub}</span> : null}
      </span>
    </div>
  );
}
function Barra({ pct, color }) {
  return <div style={{ height: 6, borderRadius: 4, background: C.suaveBg, overflow: "hidden" }}><div style={{ width: `${Math.max(2, Math.min(100, pct))}%`, height: "100%", background: color || C.rojo }} /></div>;
}
function Vacio({ children }) { return <div className="an-nota suave" style={{ padding: "10px 2px" }}>{children}</div>; }

/* ───────── 1 y 2 · Resumen: comparación, ticket y personas ───────── */
function Resumen({ ventas, ahora }) {
  const [rango, setRango] = useState("hoy");
  const r = rangosComparables(rango, ahora);
  const A = resumenPeriodo(ventas, r.A), B = resumenPeriodo(ventas, r.B);
  const cmp = comparar(A, B);
  const d = cmp.nivel === "sin-base" ? null : descomponerVenta(A, B);
  const marca = cmp.nivel === "sin-base" ? "Sin base todavía" : cmp.nivel === "igual" ? "≈ igual" : `${cmp.pct > 0 ? "▲" : "▼"} ${Math.round(Math.abs(cmp.pct))}%`;
  const colorMarca = cmp.nivel === "sube" ? "#7BD88F" : cmp.nivel === "baja" ? "#FF8A75" : "#9BA4B0";
  const nombreRango = { hoy: "hoy", semana: "en los últimos 7 días", mes: "este mes" }[rango];
  const frase = A.cuentas === 0
    ? (B.cuentas === 0 ? `Todavía no hay ventas ${nombreRango}.` : `Aún no hay ventas ${nombreRango}: aparecerán aquí apenas se cobre la primera cuenta.`)
    : cmp.pct === null
    ? "Todavía no hay suficientes ventas del período anterior para comparar (se necesitan al menos 5 cuentas)."
    : cmp.nivel === "igual" ? `Vas casi igual ${r.etiqueta}.`
    : `Vendiste ${Math.round(Math.abs(cmp.pct))}% ${cmp.pct < 0 ? "menos" : "más"} ${r.etiqueta.replace("vs. ", "que ")}.`;
  const totalEfecto = d ? Math.abs(d.afluencia) + Math.abs(d.ticket) || 1 : 1;
  return (
    <>
      <Tabs valor={rango} onChange={setRango} opciones={[["hoy", "Hoy"], ["semana", "7 días"], ["mes", "Este mes"]]} />
      <div style={styles.cajaTotalCard}>
        <span style={styles.cajaTotalLabel}>Venta neta (sin propinas)</span>
        <span style={styles.cajaTotalValue}><NumeroAnimado valor={A.venta} formato={money} /></span>
        <span style={{ fontSize: 14, fontWeight: 800, color: colorMarca }}>{marca}</span>
        <span style={styles.turnoEsperadoLabel}>{A.cuentas} {A.cuentas === 1 ? "cuenta" : "cuentas"} · antes: {money(B.venta)} ({B.cuentas})</span>
      </div>
      <div className="an-nota" style={{ marginBottom: 12 }}>{frase}</div>

      {d && Math.abs(d.total) > 0 && (
        <div className="an-caja">
          <div style={{ fontSize: 13.5, fontWeight: 800, color: C.texto, marginBottom: 8 }}>¿Por qué cambió?</div>
          <div style={{ display: "flex", height: 10, borderRadius: 6, overflow: "hidden", background: C.suaveBg, marginBottom: 10 }}>
            <div style={{ width: `${(Math.abs(d.afluencia) / totalEfecto) * 100}%`, background: C.oro }} />
            <div style={{ width: `${(Math.abs(d.ticket) / totalEfecto) * 100}%`, background: C.texto }} />
          </div>
          <Linea a={<><span style={{ color: C.oro }}>●</span> {d.afluencia >= 0 ? "Más clientes (cuentas)" : "Menos clientes (cuentas)"}</>} b={firmado(d.afluencia)} color={d.afluencia >= 0 ? C.verde : C.rojo} />
          <Linea a={<>● {d.ticket >= 0 ? "Más consumo por cuenta" : "Menos consumo por cuenta"}</>} b={firmado(d.ticket)} color={d.ticket >= 0 ? C.verde : C.rojo} />
          <div className="an-nota" style={{ marginTop: 6 }}>
            {Math.abs(d.afluencia) >= Math.abs(d.ticket)
              ? "El cambio viene sobre todo de cuánta gente llegó."
              : "El cambio viene sobre todo de cuánto consume cada cuenta: mira el menú y las sugerencias de venta."}
          </div>
        </div>
      )}

      <div className="an-titulo">Ticket y personas</div>
      <div className="an-caja">
        <Linea a="Ticket promedio por cuenta" b={<NumeroAnimado valor={A.ticket} formato={money} />} sub={`antes ${money(B.ticket)}`} />
        <Linea a="Cuentas atendidas" b={String(A.cuentas)} sub={`antes ${B.cuentas}`} />
        {A.ticketPersona !== null
          ? <Linea a="Ticket por persona" b={<NumeroAnimado valor={A.ticketPersona} formato={money} />} />
          : A.cuentas === 0 ? null : <Vacio>Anota cuántas personas había en cada mesa (en la cuenta) para ver el ticket por persona.</Vacio>}
        {A.ticketPersona !== null && A.cuentasConPersonas < A.cuentas && (
          <div className="an-nota suave">Calculado con {A.cuentasConPersonas} de {A.cuentas} cuentas que tienen personas anotadas.</div>
        )}
      </div>
      <div className="an-caja">
        <Linea a="Descuentos y cortesías" b={<NumeroAnimado valor={A.descuento} formato={money} />} color={A.descuento > 0 ? C.rojo : C.suave} />
        <Linea a="Propinas (no son venta)" b={<NumeroAnimado valor={A.propinas} formato={money} />} />
      </div>
    </>
  );
}

/* ───────── 3 · Rentabilidad real de productos ───────── */
const CLASES = {
  estrella: ["Estrella", "Se vende mucho y deja mucho", C.verde],
  caballo: ["Se vende mucho, deja poco", "Revisa su precio o su costo", C.oro],
  puzzle: ["Deja mucho, se vende poco", "Promociónalo o ponlo más visible", C.oro],
  perro: ["Vende poco y deja poco", "Candidato a salir del menú", C.rojo],
};
function Productos({ ventas, menu, insumos, plantilla, ahora, onCostos }) {
  const [dias, setDias] = useState(30);
  const [vista, setVista] = useState("mas");
  const rent = useMemo(() => rentabilidad(ventas, menu, { rango: [ahora - dias * DIA, ahora + 1], insumos, plantilla }), [ventas, menu, insumos, plantilla, dias, ahora]);
  const mu = useMemo(() => productosMuertos(ventas, menu, { ahora, dias: Math.max(30, dias) }), [ventas, menu, dias, ahora]);
  const maxM = Math.max(1, ...rent.productos.map((p) => Math.abs(p.margen)));
  const lista = vista === "mas" ? rent.productos.slice(0, 10) : rent.productos.slice().reverse().slice(0, 10);
  return (
    <>
      <Tabs valor={dias} onChange={setDias} opciones={[[7, "7 días"], [30, "30 días"], [90, "90 días"]]} />
      <div style={styles.cajaTotalCard}>
        <span style={styles.cajaTotalLabel}>Ganancia bruta de los productos</span>
        <span style={styles.cajaTotalValue}>{rent.ventaConCosto > 0 ? <>{rent.hayEstimado ? "~" : ""}<NumeroAnimado valor={rent.margenTotal} formato={money} /></> : "—"}</span>
        <span style={styles.turnoEsperadoLabel}>
          {rent.margenPct !== null ? `Margen ${Math.round(rent.margenPct)}% · ` : ""}costos conocidos en el {Math.round(rent.cobertura * 100)}% de la venta
        </span>
      </div>
      {rent.cobertura < 0.8 && rent.ventaTotal > 0 && (
        <div className="an-caja" style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div className="an-nota" style={{ flex: 1 }}>Faltan costos en parte de lo vendido, y el margen real puede ser distinto. Puedes cargarlos o usar porcentajes estimados por categoría.</div>
          <button className="an-boton" onClick={onCostos}>Costos</button>
        </div>
      )}
      <Tabs valor={vista} onChange={setVista} opciones={[["mas", "Más ganancia"], ["menos", "Menos ganancia"], ["sin", "Sin ventas"]]} />

      {vista !== "sin" && (lista.length === 0 ? <Vacio>{rent.ventaTotal > 0 ? "Hay ventas en este período, pero ninguna tiene costo cargado todavía. Carga los costos en «Costos» para ver la ganancia." : `No hay ventas en los últimos ${dias} días.`}</Vacio> : lista.map((p) => {
        const c = p.clase ? CLASES[p.clase] : null;
        return (
          <div key={p.id} className="an-caja" style={{ padding: 12, marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: C.texto }}>{p.name}</span>
              <span style={{ fontSize: 14, fontWeight: 800, color: p.margen < 0 ? C.rojo : C.texto }}>{p.estimado ? "~" : ""}{money(p.margen)}</span>
            </div>
            <div className="an-nota" style={{ margin: "2px 0 6px" }}>
              {p.qty} {p.qty === 1 ? "unidad" : "unidades"} · margen {Math.round(p.margenPct)}%{p.estimado ? " (costo estimado)" : ""}
              {c && <> · <b style={{ color: c[2] }}>{c[0]}</b></>}
            </div>
            <Barra pct={(Math.abs(p.margen) / maxM) * 100} color={p.margen < 0 ? C.rojo : C.oro} />
          </div>
        );
      }))}
      {vista !== "sin" && rent.productos.length >= 4 && (
        <div className="an-nota suave">Se ordena por ganancia en pesos, no por unidades vendidas: el más vendido no siempre es el que más deja.</div>
      )}
      {vista === "sin" && (mu.datosInsuficientes
        ? <Vacio>Todavía no hay 30 días de ventas ({Math.floor(mu.diasDeDatos)} hasta ahora). Cuando los haya, aquí verás qué productos no se venden.</Vacio>
        : <>
          <div className="an-titulo">Sin ventas en {Math.max(30, dias)} días ({mu.muertos.length})</div>
          {mu.muertos.length === 0 ? <Vacio>Todo el menú tuvo ventas. 👌</Vacio> : mu.muertos.map((m) => (
            <Linea key={m.id} a={m.name} b={m.cat || ""} />
          ))}
          <div className="an-titulo">Casi sin ventas ({mu.moribundos.length})</div>
          {mu.moribundos.length === 0 ? <Vacio>Ninguno.</Vacio> : mu.moribundos.map((m) => (
            <Linea key={m.id} a={m.name} b={`${m.qty} ${m.qty === 1 ? "unidad" : "unidades"}`} />
          ))}
          <div className="an-nota suave" style={{ marginTop: 8 }}>Los productos nuevos (menos de 14 días) y los marcados de temporada no se cuentan.</div>
        </>)}
    </>
  );
}

/* ───────── 4 · Control de pérdidas ───────── */
function Perdidas({ ventas, cuentas, ahora, usuarioActual }) {
  const [dias, setDias] = useState(7);
  const m = useMemo(() => metricasEmpleados(cuentas, ventas, [ahora - dias * DIA, ahora + 1]), [cuentas, ventas, dias, ahora]);
  const totCancel = m.empleados.reduce((s, e) => s + e.cancelMonto, 0), totDesc = m.empleados.reduce((s, e) => s + e.descMonto, 0);
  const razon = (e) => {
    const r = [];
    if (e.vsCancel !== null && e.vsCancel >= 2.5) r.push("cancela mucho más que sus compañeros");
    if (e.vsDesc !== null && e.vsDesc >= 2.5) r.push("da más descuentos que sus compañeros");
    if (e.cortesiasTotales >= 3) r.push(`${e.cortesiasTotales} cuentas regaladas completas`);
    return r.join(" · ");
  };
  return (
    <>
      <Tabs valor={dias} onChange={setDias} opciones={[[7, "7 días"], [30, "30 días"], [90, "90 días"]]} />
      <div className="an-caja">
        <Linea a="Cancelado sin cobrar" b={money(totCancel)} color={totCancel > 0 ? C.rojo : C.suave} />
        <Linea a="Descuentos y cortesías" b={money(totDesc)} color={totDesc > 0 ? C.rojo : C.suave} />
      </div>

      <div className="an-titulo">Por empleado (responsable de la cuenta)</div>
      {m.empleados.length === 0 ? <Vacio>Sin movimiento en este período.</Vacio> : m.empleados.map((e) => (
        <div key={e.nombre} className="an-caja" style={{ padding: 12, marginBottom: 8, borderColor: e.revisar ? "var(--c-c1442d-t)" : C.borde }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: C.texto }}>{e.nombre}</span>
            {e.revisar && <span style={{ fontSize: 11.5, fontWeight: 800, color: C.rojo }}>PARA REVISAR</span>}
          </div>
          <div className="an-nota" style={{ margin: "2px 0 6px" }}>{e.cuentas} cuentas · {money(e.venta)} vendidos</div>
          <Linea a={`Cancelaciones (${e.cancelN})`} b={`${money(e.cancelMonto)} · ${(e.tasaCancel * 100).toFixed(1)}%`} color={e.cancelN > 0 ? C.rojo : C.suave} />
          <Linea a={`Descuentos (${e.descN})`} b={`${money(e.descMonto)} · ${(e.tasaDesc * 100).toFixed(1)}%`} color={e.descN > 0 ? C.rojo : C.suave} />
          {e.revisar && <div className="an-nota rojo" style={{ marginTop: 4 }}>{razon(e)}. Revisa los motivos antes de sacar conclusiones.</div>}
        </div>
      ))}
      {!m.equipoSuficiente && m.empleados.length > 0 && (
        <div className="an-nota suave">Para comparar entre compañeros se necesitan al menos 3 personas con 10 o más cuentas en el período.</div>
      )}

      <div className="an-titulo">Línea de tiempo</div>
      {m.eventos.length === 0 ? <Vacio>Sin cancelaciones ni descuentos en este período.</Vacio> : m.eventos.slice(0, 40).map((e, i) => (
        <div key={`${e.ts}-${i}`} style={{ padding: "8px 0", borderBottom: `1px solid ${C.borde}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: C.texto, fontWeight: 700 }}>
            <span>{e.tipo === "cancelacion" ? "Cancelación" : "Descuento"} · mesa {e.mesa}</span><span style={{ color: C.rojo }}>{money(e.monto)}</span>
          </div>
          <div className="an-nota">{dateTimeLabel(e.ts)} · responsable: {e.responsable}{e.autorizo ? ` · autorizó: ${e.autorizo}` : ""}</div>
          {e.motivo && <div className="an-nota suave">Motivo: {e.motivo}</div>}
        </div>
      ))}

      <div className="an-caja" style={{ marginTop: 20 }}><BitacoraControl usuarioActual={usuarioActual} /></div>
    </>
  );
}

/* ───────── 5 · Planificación de la semana ───────── */
const ORDEN_SEMANA = [1, 2, 3, 4, 5, 6, 0];
function Semana({ ventas, menu, insumos, config, persistConfig, ahora }) {
  const cpm = Math.max(1, Number(config && config.cuentasPorMeseroHora) || 6);
  const plan = useMemo(() => planificacionSemanal(ventas, { ahora, cuentasPorMeseroHora: cpm }), [ventas, ahora, cpm]);
  const compras = useMemo(() => comprasSugeridas(ventas, menu, insumos, { ahora, diasAdelante: 3 }), [ventas, menu, insumos, ahora]);
  const maxPron = Math.max(1, ...plan.dias.map((d) => d.pronostico));
  const maxHeat = Math.max(1, ...plan.heat.flat());
  const totalesHora = Array.from({ length: 24 }, (_, h) => plan.heat.reduce((acc, fila) => acc + (fila[h] || 0), 0));
  const hayVentas = totalesHora.some((v) => v > 0);
  const horas = horasDesdeApertura(totalesHora); // empieza cuando abre el negocio (no a las 12 a. m.) y no corta la madrugada
  const hoy = plan.dias[new Date(ahora).getDay()];
  return (
    <>
      {!plan.suficiente && <div className="an-caja"><div className="an-nota">Todavía hay pocas ventas guardadas (se necesitan al menos 2 semanas) y estos números pueden cambiar mucho. Mejoran con cada semana de uso.</div></div>}
      {hoy && hoy.n > 0 && (
        <div style={styles.cajaTotalCard}>
          <span style={styles.cajaTotalLabel}>Un {hoy.nombre.toLowerCase()} normal</span>
          <span style={styles.cajaTotalValue}><NumeroAnimado valor={hoy.mediana} formato={money} /></span>
          <span style={styles.turnoEsperadoLabel}>Suele estar entre {money(hoy.p25)} y {money(hoy.p75)} · {hoy.n} {hoy.n === 1 ? "semana" : "semanas"} de datos</span>
        </div>
      )}
      <div className="an-titulo">Venta esperada por día</div>
      {ORDEN_SEMANA.map((w) => {
        const d = plan.dias[w];
        return (
          <div key={w} style={{ padding: "6px 0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: C.texto }}>
              <b>{d.nombre}</b><span><b>{d.n > 0 ? money(d.pronostico) : "—"}</b>{d.n > 0 && <span style={{ color: C.suave }}> · {money(d.p25)}–{money(d.p75)}</span>}</span>
            </div>
            <Barra pct={(d.pronostico / maxPron) * 100} />
          </div>
        );
      })}
      {plan.g !== 1 && <div className="an-nota suave" style={{ marginTop: 6 }}>Ajustado {plan.g > 1 ? "al alza" : "a la baja"} ({Math.round((plan.g - 1) * 100)}%) por la tendencia de las últimas 4 semanas.</div>}

      <div className="an-titulo">Cuándo se vende (promedio por hora)</div>
      {!hayVentas ? <Vacio>Aún no hay ventas para dibujar el mapa.</Vacio> : (
        <div className="an-caja" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ overflowX: "auto", padding: "14px 12px 10px" }} tabIndex={0} aria-label="Mapa de ventas por día y hora; desliza para ver todas las horas">
            <div style={{ minWidth: 48 + horas.length * 36 }}>
              <div style={{ display: "flex", gap: 6, paddingLeft: 48, marginBottom: 8 }}>
                {horas.map((h) => (
                  <div key={h} style={{ width: 30, flexShrink: 0, textAlign: "center", lineHeight: 1.15, color: C.suave }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: C.medio }}>{h % 12 === 0 ? 12 : h % 12}</div>
                    <div style={{ fontSize: 9.5 }}>{h < 12 ? "a. m." : "p. m."}</div>
                  </div>
                ))}
              </div>
              {ORDEN_SEMANA.map((w) => (
                <div key={w} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                  <div style={{ width: 42, flexShrink: 0, position: "sticky", left: 0, zIndex: 1, background: C.fondo, fontSize: 12.5, color: C.medio, fontWeight: 600 }}>{DIAS_SEMANA[w].slice(0, 3)}</div>
                  {horas.map((h) => {
                    const v = plan.heat[w][h];
                    return <div key={h} title={`${DIAS_SEMANA[w]} ${horaReloj(h)} · ${money(v)}`} style={{ width: 30, height: 28, flexShrink: 0, borderRadius: 6, background: v > 0 ? `color-mix(in srgb, var(--accent) ${Math.round(16 + 64 * (v / maxHeat))}%, var(--c-ede7d8-b))` : "var(--c-ede7d8-b)" }} />;
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="an-nota suave" style={{ padding: "0 14px 12px" }}>Más intenso = más ventas. Desliza hacia el lado para ver todas las horas.</div>
        </div>
      )}

      <div className="an-titulo">Personal sugerido en la hora pico</div>
      <div className="an-caja">
        {ORDEN_SEMANA.map((w) => { const d = plan.dias[w]; return (
          <Linea key={w} a={d.nombre} b={d.franja ? rangoHoras(d.franja.desde, d.franja.hasta) : "—"} sub={d.franja ? `${d.personalPico} ${d.personalPico === 1 ? "mesero" : "meseros"}` : "Sin datos"} />
        ); })}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 8 }}>
          <span className="an-nota">Cuentas que atiende un mesero por hora</span>
          <input type="number" min="1" max="30" inputMode="numeric" style={entrada} defaultValue={cpm}
            onBlur={(e) => { const v = Math.max(1, Math.min(30, Math.round(Number(e.target.value) || 6))); if (v !== cpm) persistConfig({ ...config, cuentasPorMeseroHora: v }); }} />
        </div>
        <div className="an-nota suave" style={{ marginTop: 4 }}>Es una guía: ajústala a la velocidad real de tu equipo.</div>
      </div>

      <div className="an-titulo">Qué comprar para los próximos 3 días</div>
      {!compras.suficiente ? <Vacio>Se necesitan 2 semanas de ventas y recetas con insumos cargados para sugerir compras.</Vacio>
        : compras.filas.length === 0 ? <Vacio>Con lo que tienes en inventario alcanza para lo esperado, o aún no hay recetas con insumos.</Vacio>
        : compras.filas.map((f) => (
          <Linea key={f.id} a={f.nombre} b={`${Math.ceil(f.comprar * 100) / 100} ${f.unidad || ""}${f.costo > 0 ? ` · ${money(f.costo)}` : ""}`} />
        ))}
    </>
  );
}

/* ───────── 6 y 7 · Costos automáticos, margen objetivo y alertas ───────── */
function Costos({ ventas, menu, persistMenu, insumos, config, persistConfig, ahora, onEditarProducto }) {
  const categorias = useMemo(() => [...new Set((menu || []).map((m) => m.cat).filter(Boolean))], [menu]);
  const activo = !!(config && config.margenActivo);
  const guardada = (config && config.plantillaCostos) || {};
  const [borrador, setBorrador] = useState(() => Object.fromEntries(categorias.map((c) => [c, guardada[c] ? String(guardada[c]) : ""])));
  const [guardado, setGuardado] = useState(false);
  const objetivo = Number(config && config.margenObjetivo) || 65;
  const plantilla = useMemo(() => (activo ? Object.fromEntries(Object.entries(guardada).map(([k, v]) => [k, Number(v) || 0])) : {}), [guardada, activo]);
  const rent = useMemo(() => rentabilidad(ventas, menu, { rango: [ahora - 30 * DIA, ahora + 1], insumos, plantilla }), [ventas, menu, insumos, plantilla, ahora]);
  // Solo entradas bien formadas: un dato viejo o a medias en `preciosPrevios` no debe tumbar la pantalla.
  const cambios = useMemo(() => Object.fromEntries(Object.entries((config && config.preciosPrevios) || {}).filter(([, c]) => c && typeof c === "object")), [config]);
  const hayCambios = Object.keys(cambios).length > 0;
  const alternar = (v) => persistConfig({ ...config, margenActivo: !!v });
  const restaurar = async (id) => {
    const c = cambios[id]; if (!c) return;
    const { [id]: _quitar, ...resto } = cambios;
    if (!persistMenu) return;
    await persistMenu((menu || []).map((m) => (m.id === id ? { ...m, price: c.anterior } : m)));
    await persistConfig({ ...config, preciosPrevios: resto });
    setAplicados((a) => { const n = { ...a }; delete n[id]; return n; });
  };
  const restaurarTodos = async () => {
    if (!persistMenu) return;
    await persistMenu((menu || []).map((m) => (cambios[m.id] ? { ...m, price: cambios[m.id].anterior } : m)));
    await persistConfig({ ...config, preciosPrevios: {} });
    setAplicados({});
  };
  const sensibilidad = (config && config.alertasSensibilidad) || "normal";
  const guardar = async () => {
    const limpio = {};
    Object.entries(borrador).forEach(([k, v]) => { const n = Math.max(0, Math.min(95, Number(v) || 0)); if (n > 0) limpio[k] = n; });
    await persistConfig({ ...config, plantillaCostos: limpio });
    setGuardado(true); setTimeout(() => setGuardado(false), 2000);
  };
  const [confirmaId, setConfirmaId] = useState(null);   // precio que espera una segunda pulsación para confirmarse
  const [aplicados, setAplicados] = useState({});         // precios ya cambiados en esta sesión
  const fijarObjetivo = (v) => { const n = Math.max(10, Math.min(90, Math.round(v))); if (n !== objetivo) persistConfig({ ...config, margenObjetivo: n }); };
  const bajos = rent.productos.filter((p) => p.margenPct !== null && p.margenPct < objetivo).slice(0, 10);
  const precioDe = (id) => { const m = (menu || []).find((x) => x.id === id); return m ? m.price : 0; };
  return (
    <>
      <div className="an-caja" style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: C.texto, display: "flex", alignItems: "center", gap: 2 }}>Costos estimados y sugerencias de precio
              <InfoTip titulo="Costos estimados y sugerencias">
                Apagado (recomendado si ya cuadraste tus precios y costos a mano): la app no estima costos ni te sugiere precios, y no cambia nada. Todo queda exactamente como lo tienes.
                <br /><br />Encendido: la app usa el % de costo por categoría para estimar márgenes y te muestra el botón “Subir el precio a…”. Cada precio que cambies queda guardado con su valor anterior para que puedas restaurarlo.
              </InfoTip>
            </div>
            <div style={{ fontSize: 12.5, color: C.suave }}>{activo ? "Activado" : "Desactivado · no se modifica nada"}</div>
          </div>
          <Interruptor valor={activo} onChange={alternar} etiqueta="Activar costos estimados y sugerencias de precio" />
        </div>
      </div>
      {hayCambios && (
        <>
          <div className="an-titulo">Precios que cambiaste con sugerencias</div>
          <div className="an-caja">
            {Object.entries(cambios).map(([id, c]) => (
              <div key={id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "6px 0" }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 14, color: C.texto, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.nombre || id}</div>
                  <div style={{ fontSize: 12, color: C.suave }}>{money(c.anterior)} → {money(c.nuevo)}</div>
                </div>
                <button className="an-boton" style={{ minHeight: 44 }} onClick={() => restaurar(id)}>Restaurar {money(c.anterior)}</button>
              </div>
            ))}
            {Object.keys(cambios).length > 1 && <button className="an-boton" style={{ marginTop: 8, minHeight: 44 }} onClick={restaurarTodos}>Restaurar todos los precios anteriores</button>}
          </div>
        </>
      )}
      {!activo ? <div className="an-nota">Con esta opción apagada, los márgenes solo usan los costos que ya cargaste en Menú y precios o en las recetas. Nada se estima ni se cambia.</div> : (
      <>
      {rent.ventaTotal <= 0 && <Vacio>Todavía no hay ventas en los últimos 30 días: cuando las haya, aquí verás qué parte de lo vendido tiene costo y qué productos quedan bajo el margen objetivo.</Vacio>}
      <div style={styles.cajaTotalCard}>
        <span style={styles.cajaTotalLabel}>Costos conocidos (últimos 30 días)</span>
        <span style={styles.cajaTotalValue}>{Math.round(rent.cobertura * 100)}%</span>
        <span style={styles.turnoEsperadoLabel}>{Math.round(rent.coberturaReal * 100)}% con costo real · {Math.round((rent.cobertura - rent.coberturaReal) * 100)}% estimado · {Math.round((1 - rent.cobertura) * 100)}% sin costo</span>
      </div>
      <Plegable estilo={caja} estiloTitulo={titulo} titulo="Costo estimado por categoría (% del precio)" resumen={`${categorias.length} categorías`}>
      <div className="an-nota" style={{ marginBottom: 4 }}>El costo de cada producto se toma, en este orden: el que quedó en la venta, el de su receta (inventario), o el porcentaje estimado de su categoría. Si no hay ninguno, el producto no entra al margen: no se inventa.</div>
        <div style={{ maxHeight: 300, overflowY: "auto", overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}>
        {categorias.length === 0 ? <Vacio>Aún no hay categorías en el menú.</Vacio> : categorias.map((c) => (
          <div key={c} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "5px 0" }}>
            <span style={{ fontSize: 13.5, color: C.texto }}>{c}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <input type="number" min="0" max="95" inputMode="decimal" placeholder="—" style={entrada} value={borrador[c] === undefined ? (guardada[c] ? String(guardada[c]) : "") : borrador[c]} onChange={(e) => setBorrador({ ...borrador, [c]: e.target.value })} />
              <span style={{ color: C.suave }}>%</span>
            </span>
          </div>
        ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
          <button className="an-boton" onClick={() => setBorrador(Object.fromEntries(Object.entries(sugerirPlantillaCostos(menu)).map(([k, v]) => [k, String(v)])))}>Usar valores sugeridos</button>
          <button className="an-boton" style={{ background: "var(--seg-on-bg)", color: "var(--seg-on-fg)" }} onClick={guardar}>{guardado ? "Guardado ✓" : "Guardar"}</button>
        </div>
        <div className="an-nota suave" style={{ marginTop: 8 }}>Los valores sugeridos son referencias generales del sector (bebidas ~25%, postres y panadería ~30%, comidas ~33%). Ajústalos a tus costos reales; lo estimado se marca con “~”.</div>
      </Plegable>

      <div className="an-titulo" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>Margen objetivo</span>
        <InfoTip titulo="¿Qué es el margen objetivo?">
          Es el porcentaje del precio de venta que quieres que te quede como ganancia después de pagar el costo del producto.
          <br /><br />Ejemplo: un producto que vendes a $10.000 y te cuesta $4.000 deja $6.000, es decir un margen de 60%. Si tu objetivo es 65%, la app te sugiere un precio más alto para llegar a él.
        </InfoTip>
      </div>
      <div className="an-caja">
        <div className="an-nota">¿Cuánto de cada venta quieres que sea ganancia?</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "10px 0 12px" }}>
          {[40, 50, 60, 65, 70, 80].map((v) => (
            <button key={v} style={{ ...styles.propinaPill, ...(objetivo === v ? styles.pillOn : {}) }} aria-pressed={objetivo === v} onClick={() => fijarObjetivo(v)}>{v}%</button>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 6 }}>
          <span className="an-nota">Otro valor</span>
          <div style={styles.stepper}>
            <button style={styles.stepBtn} aria-label="Bajar el objetivo 5 puntos" onClick={() => fijarObjetivo(objetivo - 5)}><Minus size={14} /></button>
            <span style={{ ...styles.stepVal, minWidth: 52 }}>{objetivo}%</span>
            <button style={styles.stepBtn} aria-label="Subir el objetivo 5 puntos" onClick={() => fijarObjetivo(objetivo + 5)}><Plus size={14} /></button>
          </div>
        </div>
        <Linea a="Tu margen en los últimos 30 días" b={rent.margenPct != null ? `${Math.round(rent.margenPct)}%` : "—"}
          sub={rent.margenPct == null ? "Faltan costos para calcularlo" : rent.margenPct >= objetivo ? "Cumples el objetivo" : `Te faltan ${Math.round(objetivo - rent.margenPct)} puntos`}
          color={rent.margenPct != null ? (rent.margenPct >= objetivo ? C.verde : C.rojo) : undefined} />
        {bajos.length === 0 ? <div className="an-nota" style={{ marginTop: 4 }}>Ningún producto con costo está por debajo del objetivo.</div> : (
          <>
            <div className="an-nota" style={{ margin: "12px 0 2px", fontWeight: 600, color: C.texto }}>Productos por debajo del objetivo ({bajos.length})</div>
            {bajos.map((p) => {
              const costoUnit = p.qty > 0 ? p.costo / p.qty : 0;
              const sug = precioSugerido(costoUnit, objetivo);
              const nuevo = sug ? Math.ceil(sug / 100) * 100 : 0;
              const actual = precioDe(p.id);
              const listo = aplicados[p.id];
              return (
                <div key={p.id} style={{ padding: "10px 0", borderTop: `1px solid ${C.borde}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
                    <div style={{ flex: 1, minWidth: 0, ...(onEditarProducto ? { cursor: "pointer" } : {}) }} onClick={onEditarProducto ? () => onEditarProducto(p.id) : undefined} title={onEditarProducto ? "Abrir en Menú y precios" : undefined}>
                      <div style={{ fontSize: 14.5, fontWeight: 500, color: C.texto }}>{p.name}{onEditarProducto ? " ›" : ""}</div>
                      <div style={{ fontSize: 12, color: C.suave }}>Margen {Math.round(p.margenPct)}% · costo {money(costoUnit)}</div>
                    </div>
                    {nuevo > 0 && (
                      <div style={{ flexShrink: 0, textAlign: "right" }}>
                        <div style={{ fontSize: 14.5, fontWeight: 600, color: C.texto, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{money(listo ? listo : nuevo)}</div>
                        <div style={{ fontSize: 12, color: C.suave, whiteSpace: "nowrap" }}>{listo ? "precio actualizado" : `ahora ${money(actual)}`}</div>
                      </div>
                    )}
                  </div>
                  {costoUnit >= actual && actual > 0 && <div className="an-nota rojo" style={{ marginTop: 6 }}>El costo ({money(costoUnit)}) es mayor o igual al precio ({money(actual)}). Revisa que el costo sea por unidad vendida antes de cambiar el precio.</div>}
                  {persistMenu && nuevo > actual && costoUnit < actual && !listo && (
                    <button style={{ ...styles.btnRestringido, minHeight: 40, marginTop: 8, justifyContent: "center", fontSize: 13, ...(confirmaId === p.id ? { background: "var(--chip-on-bg)", color: "var(--chip-on-fg)" } : {}) }}
                      onClick={() => {
                        if (confirmaId !== p.id) { setConfirmaId(p.id); setTimeout(() => setConfirmaId((c) => (c === p.id ? null : c)), 4000); return; }
                        persistMenu((menu || []).map((m) => (m.id === p.id ? { ...m, price: nuevo } : m)));
                        persistConfig({ ...config, preciosPrevios: { ...cambios, [p.id]: { anterior: (cambios[p.id] && cambios[p.id].anterior) || actual, nuevo, nombre: p.name, ts: Date.now() } } });
                        setAplicados((a) => ({ ...a, [p.id]: nuevo })); setConfirmaId(null);
                      }}>
                      {confirmaId === p.id ? `Toca otra vez para cambiar a ${money(nuevo)}` : `Subir el precio a ${money(nuevo)}`}
                    </button>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>

      {rent.sinCosto.length > 0 && (
        <>
          <div className="an-titulo">Vendidos sin costo ({rent.sinCosto.length})</div>
          <div className="an-caja">{rent.sinCosto.slice(0, 12).map((p) => <Linea key={p.id} a={p.name} b={<>{p.cat || ""}{onEditarProducto ? " ›" : ""}</>} onClick={onEditarProducto ? () => onEditarProducto(p.id) : undefined} />)}
            <div className="an-nota suave" style={{ marginTop: 6 }}>Ponles costo en Menú y precios, arma su receta en inventario, o asigna un % a su categoría arriba.</div></div>
        </>
      )}

      <div className="an-titulo">Alertas automáticas</div>
      <div className="an-caja">
        <div className="an-nota" style={{ marginBottom: 8 }}>Avisan cuando algo se sale de lo habitual del negocio (mismo día de la semana y misma hora): ventas bajas, ticket bajo, cancelaciones y descuentos fuera de lo normal.</div>
        <Tabs valor={sensibilidad} onChange={(v) => persistConfig({ ...config, alertasSensibilidad: v })} opciones={[["apagada", "Apagadas"], ["baja", "Pocas"], ["normal", "Normal"], ["alta", "Muchas"]]} />
      </div>
      </>
      )}
    </>
  );
}

const ReportesView = perezoso(() => import("./Reportes.jsx"), "ReportesView");

/* ───────── Pantalla ───────── */
export function Analisis({ turnos, equipo, mesas, onDetalle, cuentasVivas, ordersVivos, cuentasParaHistorial, ordersParaHistorial, historialCompleto, cargarHistorialCompleto, onIr, usuarioActual, onEditarProducto, onClose, menu, persistMenu, insumos, config, persistConfig, cuentasAnalisis, ordersAnalisis, cargarHistorialReciente, historialListo, errorHistorial, cargandoHistorial }) {
  const [tab, setTab] = useState("reportes");
  const ahora = useAhora();   // se renueva solo (cada 5 min y al volver a la app); antes quedaba fijo al abrir la pantalla
  // Se piden los últimos 120 días una sola vez: lo que ya está en vivo (~35 días) no alcanza para 8 semanas ni para el mes pasado,
  // y traer TODO el historial pesaría cada vez más con los años.
  useEffect(() => { if (cargarHistorialReciente) cargarHistorialReciente(120); }, [cargarHistorialReciente]);
  const ventas = useMemo(() => prepararVentas(cuentasAnalisis || [], ordersAnalisis || []), [cuentasAnalisis, ordersAnalisis]);
  const plantilla = useMemo(() => ((config && config.margenActivo) ? Object.fromEntries(Object.entries((config && config.plantillaCostos) || {}).map(([k, v]) => [k, Number(v) || 0])) : {}), [config]);
  return (
    <>
      <CabeceraAdmin titulo="Análisis y reportes" onClose={onClose} />
      <div className="ancho ancho-admin" style={{ ...styles.menuScroll, paddingBottom: 40 }}>
        <Tabs valor={tab} onChange={setTab} opciones={[["reportes", "Reportes"], ["resumen", "Comparativo"], ["productos", "Productos"], ["perdidas", "Pérdidas"], ["semana", "Semana"], ["costos", "Costos"]]} />
        {cargandoHistorial && !historialListo && <div className="an-nota suave" style={{ marginBottom: 10 }}>Cargando los últimos 120 días…</div>}
        {errorHistorial && <div className="an-nota rojo" style={{ marginBottom: 10 }}>No se pudo cargar el historial: se muestran solo los últimos días. Revisa tu conexión y vuelve a entrar.</div>}
        <Transicion clave={tab} indice={["reportes", "resumen", "productos", "perdidas", "semana", "costos"].indexOf(tab)}>
        {/* Si una pestaña falla al dibujarse, solo esa muestra el aviso; las pestañas y la cabecera siguen. key={tab}: al cambiar de pestaña se reinicia. */}
        <LimiteErrores key={tab} compacto origen={`analisis:${tab}`} texto="esta pestaña">
        {tab === "reportes" && (
          <React.Suspense fallback={<div className="an-nota" style={{ padding: "14px 0" }}>Cargando reportes…</div>}>
            <ReportesView incrustado turnos={turnos} equipo={equipo} mesas={mesas} onVerProducto={onDetalle ? (id) => onDetalle({ tipo: "producto", id }) : undefined} onVerCategoria={onDetalle ? (cat) => onDetalle({ tipo: "categoria", cat }) : undefined} cuentas={cuentasVivas || []} orders={ordersVivos || []} menu={menu || []} insumos={insumos || []} usuarioActual={usuarioActual} onIr={onIr} config={config}
              cuentasParaHistorial={cuentasParaHistorial} ordersParaHistorial={ordersParaHistorial} historialCompleto={historialCompleto} cargarHistorialCompleto={cargarHistorialCompleto} />
          </React.Suspense>
        )}
        {tab === "resumen" && <Resumen ventas={ventas} ahora={ahora} />}
        {tab === "productos" && <Productos ventas={ventas} menu={menu || []} insumos={insumos || []} plantilla={plantilla} ahora={ahora} onCostos={() => setTab("costos")} />}
        {tab === "perdidas" && <Perdidas ventas={ventas} cuentas={cuentasAnalisis || []} ahora={ahora} usuarioActual={usuarioActual} />}
        {tab === "semana" && <Semana ventas={ventas} menu={menu || []} insumos={insumos || []} config={config} persistConfig={persistConfig} ahora={ahora} />}
        {tab === "costos" && <Costos ventas={ventas} menu={menu || []} persistMenu={persistMenu} insumos={insumos || []} config={config} persistConfig={persistConfig} ahora={ahora} onEditarProducto={onEditarProducto} />}
        </LimiteErrores>
        </Transicion>
      </div>
    </>
  );
}

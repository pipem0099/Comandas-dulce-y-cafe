import React, { useMemo, useState } from "react";
import { money } from "../logica.js";
import { FilaDato, Plegable } from "../componentes/Comunes.jsx";
import { InfoTip } from "../componentes/InfoTip.jsx";
import { DetalleDiaHoja } from "../componentes/DetalleDiaHoja.jsx";
import { dayLabel } from "../utilidades.js";
import { porDiaSemana, porCategoria, porDia, productosJuntos, comparativaPeriodo } from "../analiticaReportes.js";
import { styles } from "../estilos.js";

/* Cuerpo del reporte, en cuatro bloques con título propio: ¿vamos mejor o peor? (comparación), ¿cuándo se vende? (hora, día, día de la
   semana), ¿qué se vende? (productos, categorías, combinaciones) y ¿quién vende? (meseros). Lo que se toca (un día, una categoría, un
   producto) se abre en una hoja encima, sin salir de la pantalla. */
/* Bloque con título grande y una línea que dice para qué sirve; dentro van las secciones plegables. */
export function Grupo({ titulo, ayuda, children }) {
  return (
    <section className="rep-grupo">
      <h3 className="rep-grupo-titulo">{titulo}</h3>
      {ayuda && <div className="rep-grupo-ayuda">{ayuda}</div>}
      {children}
    </section>
  );
}
const pct = (p) => (p === null ? "—" : `${p >= 0 ? "+" : ""}${Math.round(p)}%`);
const signo = (n) => (n >= 0 ? "+" : "−");
const colorDe = (n) => (n > 0 ? "var(--c-5b7553-t)" : n < 0 ? "var(--c-c1442d-t)" : "var(--c-8a8272-t)");

/* Sección del reporte que se abre y se cierra: así la pantalla no es una lista interminable. El título dice qué es y el resumen
   (una línea) deja ver lo importante sin abrirla. El texto de ayuda (antes un ⓘ junto al título) va como primera línea del cuerpo. */
export function SeccionR({ titulo, resumen, nota, inicialAbierto = false, children }) {
  return (
    <Plegable titulo={titulo} resumen={resumen} inicialAbierto={inicialAbierto} estilo={{ marginTop: 18, borderTop: "1px solid var(--c-ede7d8-o)", paddingTop: 4 }} estiloTitulo={{ ...styles.catLabel, marginBottom: 0 }}>
      <div>
        {nota && <div className="rep-nota">{nota}</div>}
        {children}
      </div>
    </Plegable>
  );
}

export function ReportesExtra({ rango, pagadas, orders, menu, cuentasBase, ordersBase, historialListo, onVerDia, onAbrirCategoria, mesas, config, usuarioActual, grafico, top5, meseros }) {
  // Sin `onVerDia` (caso normal en Análisis), el día se abre en una hoja encima de esta misma pantalla: no se sale del módulo.
  const [diaAbierto, setDiaAbierto] = useState(null);
  const semana = useMemo(() => porDiaSemana(pagadas, orders), [pagadas, orders]);
  const dias = useMemo(() => porDia(pagadas, orders), [pagadas, orders]);
  const cats = useMemo(() => porCategoria(pagadas, orders, menu), [pagadas, orders, menu]);
  const juntos = useMemo(() => productosJuntos(pagadas, orders), [pagadas, orders]);
  const cmp = useMemo(() => comparativaPeriodo(rango, cuentasBase, ordersBase), [rango, cuentasBase, ordersBase]);

  const maxSemana = Math.max(1, ...semana.filas.map((f) => f.promedio));
  const totalCats = cats.reduce((s, c) => s + c.total, 0) || 1;
  const hayVentas = pagadas.length > 0;

  const textoDia = onVerDia ? "Toca un día para abrirlo en el Historial con todas sus cuentas." : "Toca un día para ver su detalle: total, métodos de pago y cuentas cobradas.";
  const compListo = historialListo && cmp && !(cmp.total.anterior === 0 && cmp.cuentas.anterior === 0);
  return (
    <>
      {cmp && (
        <Grupo titulo="¿Vamos mejor o peor?" ayuda="Este período contra el anterior.">
          <SeccionR inicialAbierto titulo={`COMPARADO CON ${cmp.etiquetaB.toUpperCase()}`} resumen={compListo ? `Ventas ${pct(cmp.total.pct)}` : undefined}>
            {!historialListo ? <div style={styles.cajaEmptyText}>Cargando el historial para comparar…</div> : cmp.total.anterior === 0 && cmp.cuentas.anterior === 0 ? (
              <div style={styles.cajaEmptyText}>No hay ventas en ese período para comparar.</div>
            ) : (
              [["Ventas", cmp.total, money], ["Cuentas cobradas", cmp.cuentas, (v) => String(Math.round(v))], ["Ticket promedio", cmp.ticket, money]].map(([nombre, m, f], i, arr) => (
                <FilaDato key={nombre} nombre={nombre} detalle={`Antes: ${f(m.anterior)} · Ahora: ${f(m.actual)}`} ultima={i === arr.length - 1}
                  valor={`${pct(m.pct)} · ${signo(m.dif)}${nombre === "Cuentas cobradas" ? Math.abs(Math.round(m.dif)) : money(Math.abs(m.dif))}`} valorColor={colorDe(m.dif)} />
              ))
            )}
          </SeccionR>
        </Grupo>
      )}

      <Grupo titulo="¿Cuándo se vende?" ayuda="Las horas y los días con más movimiento.">
        {grafico}
        {hayVentas && dias.length > 1 && (
          <>
            <SeccionR titulo="VENTAS POR DÍA" nota={textoDia} resumen={`${dias.length} ${dias.length === 1 ? "día" : "días"} · ${money(dias.reduce((a, d) => a + d.total, 0))}`}>
              {dias.slice(0, 31).map((d, i, arr) => (
                <FilaDato key={d.key} nombre={dayLabel(d.ts)} detalle={`${d.cuentas} ${d.cuentas === 1 ? "cuenta" : "cuentas"}`} valor={`${money(d.total)} ›`} ultima={i === arr.length - 1} onClick={onVerDia ? () => onVerDia(d.key) : () => setDiaAbierto(d.key)} />
              ))}
            </SeccionR>
            {diaAbierto && <DetalleDiaHoja dia={diaAbierto} cuentas={cuentasBase || []} orders={ordersBase || orders} mesas={mesas} config={config} usuarioActual={usuarioActual} onCerrar={() => setDiaAbierto(null)} />}
          </>
        )}
        {hayVentas && (
          <SeccionR titulo="VENTAS POR DÍA DE LA SEMANA" nota="La barra es lo que se vende en un día así, en promedio (no el total), para que un mes con cinco sábados no engañe."
            resumen={semana.mejorIndice >= 0 ? `Mejor día: ${semana.filas[semana.mejorIndice].nombre.toLowerCase()}` : undefined}>
            <div className="rep-semana">
              {semana.filas.map((f) => {
                const mejor = f.i === semana.mejorIndice;
                return (
                  <div key={f.i} className="rep-semana-fila">
                    <span className={mejor ? "rep-semana-dia mejor" : "rep-semana-dia"}>{f.nombre}</span>
                    <span className="rep-semana-pista">
                      <span className={mejor ? "rep-semana-barra mejor" : "rep-semana-barra"} style={{ width: `${Math.round((f.promedio / maxSemana) * 100)}%` }} />
                    </span>
                    <span className={f.total ? "rep-semana-valor" : "rep-semana-valor vacio"}>{f.total ? money(f.promedio) : "—"}</span>
                  </div>
                );
              })}
            </div>
            {semana.mejorIndice >= 0 && <div className="rep-nota">Tu mejor día es el <b>{semana.filas[semana.mejorIndice].nombre.toLowerCase()}</b>: {money(semana.filas[semana.mejorIndice].promedio)} en promedio.</div>}
          </SeccionR>
        )}
      </Grupo>

      <Grupo titulo="¿Qué se vende?" ayuda="Los productos, las categorías y lo que se pide junto.">
        {top5}
        {cats.length > 0 && (
          <SeccionR titulo="VENTAS POR CATEGORÍA" nota="Toca una categoría para ver los productos que la forman." resumen={`${cats.length} ${cats.length === 1 ? "categoría" : "categorías"} · la mayor: ${cats[0].cat}`}>
            {cats.map((c, i) => (
              <FilaDato key={c.cat} varias nombre={c.cat} detalle={`${c.qty} ${c.qty === 1 ? "vendido" : "vendidos"} · ${Math.round((c.total / totalCats) * 100)}% de las ventas`} valor={`${money(c.total)} ›`} ultima={i === cats.length - 1}
                onClick={onAbrirCategoria ? () => onAbrirCategoria(c.cat) : undefined} />
            ))}
          </SeccionR>
        )}
        {hayVentas && (
          <SeccionR titulo="PRODUCTOS QUE SE PIDEN JUNTOS" nota="El porcentaje es de todas las cuentas del período: cuántas llevaron los dos productos a la vez. Sirve para armar combos o sugerir uno al pedir el otro."
            resumen={juntos.pares.length ? `${juntos.pares.length} ${juntos.pares.length === 1 ? "combinación" : "combinaciones"} · la más común: ${Math.round(juntos.pares[0].pct)}% de las cuentas` : "Sin combinaciones todavía"}>
            {juntos.pares.length === 0 ? (
              <div style={styles.cajaEmptyText}>Todavía no hay combinaciones que se repitan en este período (se muestran las que aparecen en 2 cuentas o más).</div>
            ) : (
              <>
                {juntos.pares.map((p, i) => (
                  <FilaDato key={p.a + p.b} varias nombre={`${p.a} + ${p.b}`} detalle={`${p.cuentas} ${p.cuentas === 1 ? "cuenta" : "cuentas"}`} valor={`${Math.round(p.pct)}%`} ultima={i === juntos.pares.length - 1} />
                ))}
                <div className="rep-nota">Idea: ofrece <b>{juntos.pares[0].a}</b> con <b>{juntos.pares[0].b}</b> como combo, o sugiérelo al tomar el pedido.</div>
              </>
            )}
          </SeccionR>
        )}
      </Grupo>

      <Grupo titulo="¿Quién vende?" ayuda="Lo que vendió cada mesero en el período.">
        {meseros}
      </Grupo>
    </>
  );
}

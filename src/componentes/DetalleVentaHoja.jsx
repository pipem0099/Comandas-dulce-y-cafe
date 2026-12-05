import React, { useMemo } from "react";
import { X } from "lucide-react";
import { Hoja } from "./Hoja.jsx";
import { FilaDato } from "./Comunes.jsx";
import { styles } from "../estilos.js";
import { money } from "../logica.js";
import { detalleVenta } from "../analiticaReportes.js";

/* Detalle de UNA categoría o UN producto dentro de «Análisis y reportes» (hoja flotante). Antes, tocar una categoría o un producto
   sacaba de la pantalla hacia Menú y precios y costaba volver a la sección. Ahora se abre aquí encima; ir al menú es un botón aparte.
   Solo lee: usa las cuentas y pedidos del período que la pantalla ya tiene cargados. */
const cerrarBtn = { width: 36, height: 36, borderRadius: 18, border: "none", background: "var(--c-ede7d8-b)", color: "var(--c-5c5648-t)", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 };

export function DetalleVentaHoja({ filtro, pagadas, orders, menu, etiquetaPeriodo, onIrMenu, onCerrar }) {
  const esCategoria = filtro && filtro.cat !== undefined;
  const nombre = esCategoria ? filtro.cat : filtro && filtro.nombre;
  const d = useMemo(() => detalleVenta(pagadas, orders, menu, filtro), [pagadas, orders, menu, filtro]);
  return (
    <Hoja onCerrar={onCerrar} ancho={560} gap={10} label={esCategoria ? "Detalle de la categoría" : "Detalle del producto"} z={70} centro>
      {({ cerrar }) => (
        <>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
            <div style={{ minWidth: 0 }}>
              <div style={styles.pageEyebrow}>{esCategoria ? "CATEGORÍA" : "PRODUCTO"}{etiquetaPeriodo ? ` · ${etiquetaPeriodo.toUpperCase()}` : ""}</div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, color: "var(--c-242019-t)", overflowWrap: "anywhere" }}>{nombre}</div>
              <div style={{ ...styles.cajaTotalValue, color: "var(--c-242019-t)", marginTop: 2 }}>{money(d.total)}</div>
            </div>
            <button type="button" onClick={cerrar} aria-label="Cerrar" style={cerrarBtn}><X size={18} /></button>
          </div>

          {d.qty === 0 ? (
            <div style={styles.cajaEmptyText}>No hay ventas de esto en el período con los datos cargados.</div>
          ) : (
            <div>
              <FilaDato nombre="Vendidos" valor={String(d.qty)} />
              <FilaDato nombre="Parte de las ventas" detalle="del total vendido en el período" valor={`${d.pct < 1 ? "<1" : Math.round(d.pct)}%`} />
              <FilaDato nombre="Cuentas donde aparece" valor={String(d.cuentas)} ultima={!esCategoria} />
              {esCategoria && (
                <>
                  <div style={{ ...styles.catLabel, marginTop: 14 }}>PRODUCTOS DE ESTA CATEGORÍA · {d.productos.length}</div>
                  {d.productos.map((p, i) => (
                    <FilaDato key={p.name} varias nombre={p.name} detalle={`${p.qty} ${p.qty === 1 ? "vendido" : "vendidos"}`} valor={money(p.total)} ultima={i === d.productos.length - 1} />
                  ))}
                </>
              )}
            </div>
          )}
          {onIrMenu && <button type="button" style={{ ...styles.exportLink, alignSelf: "flex-start", minHeight: 44 }} onClick={() => { cerrar(); onIrMenu(); }}>{esCategoria ? "Ver en Menú y precios" : "Editar en Menú y precios"}</button>}
        </>
      )}
    </Hoja>
  );
}

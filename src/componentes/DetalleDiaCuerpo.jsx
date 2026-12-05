import React, { useState } from "react";
import { Chevron, Despliegue } from "./Comunes.jsx";
import { FacturaCuenta } from "./FacturaCuenta.jsx";
import { mostrarComprobante } from "../comprobante.jsx";
import { METODO_META } from "../constantes.js";
import { styles } from "../estilos.js";
import { money } from "../logica.js";
import { useAjustesFiscales, useFacturasEnCola } from "../useFacturacion.js";
import { mesaNombre, tieneRol, timeLabel } from "../utilidades.js";

/* Cuerpo del detalle de UN día (lo de debajo del encabezado): cobrado por método de pago, cuentas cobradas (con filtro de
   descuentos, pagos divididos, comprobante y factura) y productos vendidos. Lo comparten Caja → Historial (en pantalla) y
   Análisis → hoja del día, para que los dos muestren siempre lo mismo. Cada uno pone su propio encabezado (título, imprimir, cerrar).
   `d` es el día de buildHistory; `cuentas` y `orders` son los datos cargados (para abrir el comprobante y la factura).
   `soloDescuentoInicial` deja el filtro puesto al entrar (llegada desde la alerta de descuentos). */
const seccionBtn = { ...styles.catLabel, marginTop: 18, display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", minHeight: 44, padding: 0, border: "none", background: "transparent", cursor: "pointer", textAlign: "left" };

export function DetalleDiaCuerpo({ d, cuentas, orders, mesas, usuarioActual, soloDescuentoInicial = false }) {
  // «Cuentas cobradas» viene abierto: así el detalle no deja media pantalla vacía (la impresión siempre muestra todo).
  const [cuentasAbiertas, setCuentasAbiertas] = useState(true);
  const [productosAbiertos, setProductosAbiertos] = useState(false);
  const [expandedCuentaId, setExpandedCuentaId] = useState(null);
  const [facturaId, setFacturaId] = useState(null);   // la factura de una cuenta se abre a demanda (evita escuchar cientos de cuentas a la vez)
  const [soloDescuento, setSoloDescuento] = useState(!!soloDescuentoInicial);
  const ajustesFiscales = useAjustesFiscales();
  const facturasEnCola = useFacturasEnCola();
  const esAdmin = tieneRol(usuarioActual, "admin");
  const cuentaReal = (id) => (cuentas || []).find((x) => x.id === id);
  const productos = Object.entries(d.productos).sort((a, b) => b[1].subtotal - a[1].subtotal);

  return (
    <>
      <div style={styles.metodoBreakdownRowLight}>
        {Object.entries(METODO_META).map(([key, meta]) => {
          const Icon = meta.icon;
          return (
            <div key={key} style={styles.metodoBreakdownItemLight}>
              <Icon size={13} color={meta.color} /><span style={styles.metodoBreakdownLabelLight}>{meta.label}</span><span style={styles.metodoBreakdownValueLight}>{money(d.porMetodo[key] || 0)}</span>
            </div>
          );
        })}
      </div>

      <button type="button" aria-expanded={cuentasAbiertas} onClick={() => setCuentasAbiertas((v) => !v)} className="no-imprimir" style={seccionBtn}>
        <span>CUENTAS COBRADAS ESE DÍA · {soloDescuento ? `${d.cuentas.filter((c) => c.descuento).length} CON DESCUENTO` : d.cuentas.length}</span>
        <Chevron abierto={cuentasAbiertas} size={16} />
      </button>
      {d.cuentas.some((c) => c.descuento) && (
        <button type="button" className="no-imprimir" aria-pressed={soloDescuento} onClick={() => setSoloDescuento((v) => !v)}
          style={{ ...styles.propinaPill, ...(soloDescuento ? styles.pillOn : {}), minHeight: 36, marginBottom: 8, alignSelf: "flex-start" }}>
          {soloDescuento ? "✓ Solo con descuento" : "Solo con descuento"}
        </button>
      )}
      <Despliegue abierto={cuentasAbiertas}>{d.cuentas.filter((c) => !soloDescuento || c.descuento).slice().sort((a, b) => a.pagadaTs - b.pagadaTs).map((c) => {
        const dividida = c.pagos && c.pagos.length > 1;
        const isExpanded = expandedCuentaId === c.id;
        const meta = !dividida && c.pagos && c.pagos[0] ? METODO_META[c.pagos[0].metodoPago] : null;
        return (
          <div key={c.id}>
            <button type="button" style={{ ...styles.cierreRow, width: "100%", background: "transparent", border: "none", cursor: dividida ? "pointer" : "default", textAlign: "left" }} onClick={() => dividida && setExpandedCuentaId(isExpanded ? null : c.id)}>
              <span style={styles.cierreDate}>
                {meta && <meta.icon size={12} color={meta.color} style={{ marginRight: 5, verticalAlign: -2 }} />}
                {mesaNombre(mesas, c.mesa)}{c.mesero ? ` · ${c.mesero}` : ""} · cobrada {timeLabel(c.pagadaTs)}
                {dividida && <span style={styles.dividedTag}> · dividida en {c.pagos.length} pagos <Chevron abierto={isExpanded} size={13} style={{ verticalAlign: -2, display: "inline-block" }} /></span>}
              </span>
              <span style={styles.cierrePedidos}>{c.itemCount} ítems</span>
              <span style={styles.cierreTotal}>{money(c.total)}</span>
            </button>
            <button type="button" style={styles.comprobanteLink} onClick={() => { const real = cuentaReal(c.id); if (real) mostrarComprobante({ tipo: "comprobante", cuenta: real, orders: orders || [] }); }}>Ver comprobante</button>
            {ajustesFiscales && ajustesFiscales.activa && (facturaId === c.id
              ? <div style={{ padding: "0 4px 10px" }}><FacturaCuenta cuenta={cuentaReal(c.id) || { id: c.id, estado: "pagada", pagadaTs: c.pagadaTs }} ajustes={ajustesFiscales} esAdmin={esAdmin} enCola={facturasEnCola.has(c.id)} /></div>
              : <button type="button" style={styles.comprobanteLink} onClick={() => setFacturaId(c.id)}>Factura electrónica</button>)}
            {dividida && isExpanded && (
              <div style={styles.pagosRegistradosBox}>
                {c.pagos.map((p) => {
                  const pmeta = METODO_META[p.metodoPago]; const PIcon = pmeta ? pmeta.icon : null;
                  return (
                    <div key={p.id} style={styles.pagoRow}>
                      <span style={styles.pagoIcono}>{PIcon && <PIcon size={14} color="var(--pago-ok)" />}</span>
                      <div style={styles.pagoRowMid}>
                        <span style={styles.pagoRowEtiqueta}>{p.etiqueta || "Cuenta completa"}</span>
                        {p.tipo === "por_producto" && (p.items || []).length > 0 && <span style={styles.pagoRowItems}>{p.items.map((it) => `${it.qty}× ${it.name}`).join(", ")}</span>}
                        <span style={styles.pagoRowTime}>{timeLabel(p.ts)} · {pmeta ? pmeta.label : p.metodoPago}{p.procesadoPor ? ` · cobró ${p.procesadoPor}` : ""}</span>
                        {p.propinaVuelta > 0 && <span style={styles.pagoRowItems}>Incluye {money(p.propinaVuelta)} de propina (la vuelta)</span>}
                      </div>
                      <span style={styles.pagoRowMonto}>{money(p.monto)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}</Despliegue>

      <button type="button" aria-expanded={productosAbiertos} onClick={() => setProductosAbiertos((v) => !v)} className="no-imprimir" style={seccionBtn}>
        <span>PRODUCTOS VENDIDOS · {productos.length}</span>
        <Chevron abierto={productosAbiertos} size={16} />
      </button>
      <Despliegue abierto={productosAbiertos}>{productos.map(([name, p]) => (
        <div key={name} style={styles.cajaProductRow}><span style={styles.cajaProductQty}>{p.qty}×</span><span style={styles.cajaProductName}>{name}</span><span style={styles.cajaProductSubtotal}>{money(p.subtotal)}</span></div>
      ))}</Despliegue>
    </>
  );
}

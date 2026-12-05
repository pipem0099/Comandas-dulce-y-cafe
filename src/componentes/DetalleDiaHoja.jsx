import React, { useMemo } from "react";
import { Printer, X } from "lucide-react";
import { Hoja } from "./Hoja.jsx";
import { DetalleDiaCuerpo } from "./DetalleDiaCuerpo.jsx";
import { HojaDia } from "../hojas.jsx";
import { imprimir } from "../impresion.jsx";
import { styles } from "../estilos.js";
import { money } from "../logica.js";
import { buildHistory, dayKey, dayLabel, tieneRol } from "../utilidades.js";

/* Detalle de UN día dentro de «Análisis y reportes» (hoja flotante): total vendido, cobrado por método de pago,
   cuentas cobradas y productos vendidos. Es el mismo detalle que muestra Caja → Historial, pero sin sacar a la persona
   de Análisis. Solo lee: usa las cuentas y pedidos que la pantalla de reportes ya tiene cargados (no pide nada nuevo). */
const cerrarBtn = { width: 36, height: 36, borderRadius: 18, border: "none", background: "var(--c-ede7d8-b)", color: "var(--c-5c5648-t)", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 };

export function DetalleDiaHoja({ dia, cuentas, orders, mesas, config, usuarioActual, onCerrar }) {
  const esAdmin = tieneRol(usuarioActual, "admin");

  const d = useMemo(() => {
    const { days } = buildHistory(cuentas || [], orders || []);
    return days[dia] || null;
  }, [cuentas, orders, dia]);
  const canceladasDelDia = useMemo(
    () => (cuentas || []).filter((c) => c.estado === "cancelada" && (c.montoCancelado || 0) > 0 && c.canceladaTs && dayKey(c.canceladaTs) === dia),
    [cuentas, dia]
  );
  const mesasAtendidas = d ? new Set(d.cuentas.map((c) => c.mesa)).size : 0;

  return (
    <Hoja onCerrar={onCerrar} ancho={600} gap={10} label="Detalle del día" z={70} centro>
      {({ cerrar }) => (
        <>
          {!d ? (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 21, fontWeight: 700, color: "var(--c-242019-t)" }}>Detalle del día</div>
                <button type="button" onClick={cerrar} aria-label="Cerrar" style={cerrarBtn}><X size={18} /></button>
              </div>
              <div style={styles.cajaEmptyText}>No hay cuentas cobradas en este día con los datos cargados.</div>
            </>
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={styles.pageEyebrow}>{dayLabel(d.ts)}</div>
                  <div style={{ ...styles.cajaTotalValue, color: "var(--c-242019-t)" }}>{money(d.total)}</div>
                  <div style={{ fontSize: 13, color: "var(--c-8a8272-t)", marginTop: 2 }}>{mesasAtendidas} {mesasAtendidas === 1 ? "mesa atendida" : "mesas atendidas"} · {d.cuentas.length} {d.cuentas.length === 1 ? "cuenta" : "cuentas"}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  {esAdmin && <button type="button" style={styles.exportLink} onClick={() => imprimir(<HojaDia d={d} orders={orders} mesas={mesas} canceladas={canceladasDelDia} config={config} usuario={usuarioActual} />)}><Printer size={14} style={{ verticalAlign: -2, marginRight: 5 }} />Imprimir</button>}
                  <button type="button" onClick={cerrar} aria-label="Cerrar" style={cerrarBtn}><X size={18} /></button>
                </div>
              </div>

              <DetalleDiaCuerpo d={d} cuentas={cuentas} orders={orders} mesas={mesas} usuarioActual={usuarioActual} />
            </>
          )}
        </>
      )}
    </Hoja>
  );
}

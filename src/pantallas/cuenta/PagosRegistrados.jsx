import React from "react";
import { money } from "../../logica.js";
import { METODO_META } from "../../constantes.js";
import { MODO_PROPINA_META } from "../../propinaSplit.js";
import { styles } from "../../estilos.js";
import { timeLabel } from "../../utilidades.js";

/* Lista de los pagos ya registrados en la cuenta (método, hora, quién cobró, propina incluida). Sin pagos no muestra nada. */
export function PagosRegistrados({ pagos, cuenta }) {
  if (!pagos || pagos.length === 0) return null;
  return (
    <div style={styles.pagosRegistradosBox}>
      <div style={styles.pagosRegistradosLabel}>PAGOS REGISTRADOS</div>
      {pagos.map((p) => {
        const meta = METODO_META[p.metodoPago]; const Icon = meta.icon;
        return (
          <div key={p.id} style={styles.pagoRow}>
            <span style={styles.pagoIcono}><Icon size={14} color="var(--pago-ok)" /></span>
            <div style={styles.pagoRowMid}>
              <span style={styles.pagoRowEtiqueta}>{p.etiqueta || "Cuenta completa"}</span>
              {p.tipo === "por_producto" && (p.items || []).length > 0 && <span style={styles.pagoRowItems}>{p.items.map((it) => `${it.qty}× ${it.name}`).join(", ")}</span>}
              <span style={styles.pagoRowTime}>{timeLabel(p.ts)} · {meta.label}{p.procesadoPor ? ` · cobró ${p.procesadoPor}` : ""}</span>
              {p.propinaMonto > 0 && <span style={styles.pagoRowItems}>Incluye {money(p.propinaMonto)} de propina{cuenta.propinaModo ? ` (${MODO_PROPINA_META[cuenta.propinaModo] ? MODO_PROPINA_META[cuenta.propinaModo].label.toLowerCase() : cuenta.propinaModo})` : ""}</span>}
              {p.propinaVuelta > 0 && <span style={styles.pagoRowItems}>Incluye {money(p.propinaVuelta)} de propina (la vuelta)</span>}
            </div>
            <span style={styles.pagoRowMonto}>{money(p.monto)}</span>
          </div>
        );
      })}
    </div>
  );
}

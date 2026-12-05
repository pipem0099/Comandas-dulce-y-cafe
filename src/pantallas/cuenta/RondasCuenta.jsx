import React from "react";
import { itemNombre, money } from "../../logica.js";
import { styles } from "../../estilos.js";
import { orderTotal, timeLabel } from "../../utilidades.js";

/* Cada pedido de la cuenta es una ronda, en su propia tarjeta (solo muestra: no cobra ni cambia nada). */
export function RondasCuenta({ ords, cuenta }) {
  return (
    <div style={styles.rondasBox}>
      {ords.slice().sort((a, b) => a.ts - b.ts).map((o, idx) => (
        <div key={o.id} style={styles.rondaCard}>
          <div style={styles.rondaHead}>
            <span style={styles.rondaTitulo}>Ronda {idx + 1}</span>
            <span style={styles.rondaMeta}>{timeLabel(o.ts)}{cuenta.mesero ? ` · ${cuenta.mesero}` : ""}</span>
            <span className="cu-flex1" />
            <span style={styles.rondaTotal}>{money(orderTotal(o))}</span>
          </div>
          {o.items.map((it, i) => (
            <div key={i} style={styles.rondaItem}>
              <span style={styles.rondaQty}>{it.qty}×</span>
              <span style={{ flex: 1, minWidth: 0 }}>{itemNombre(it)}{it.nota ? <span style={styles.rondaNota}> “{it.nota}”</span> : null}</span>
              <span style={styles.rondaPrecio}>{money((it.price || 0) * it.qty)}</span>
            </div>
          ))}
          {o.nota && <div style={styles.rondaNota}>Nota: {o.nota}</div>}
        </div>
      ))}
    </div>
  );
}

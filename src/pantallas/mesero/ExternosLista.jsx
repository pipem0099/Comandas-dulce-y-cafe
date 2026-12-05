import React from "react";
import { ShoppingBag, Bike } from "lucide-react";
import { styles } from "../../estilos.js";
import { esExterna } from "../../logica.js";
import { estadoVisualMesa, cuentaOrders, mesaNombre, timeLabel } from "../../utilidades.js";

/* «Para llevar y domicilios»: botones para crear uno y la lista de los que están abiertos. */
export function ExternosLista({ cuentas, orders, mesas, enterMesa, setNuevoExterno }) {
  return (
    <div className="ancho" style={styles.externosWrap}>
      <div style={styles.catLabel}>PARA LLEVAR Y DOMICILIOS</div>
      <div className="ms-fila-gap8">
        <button data-atajo="nuevo" style={styles.externoBtn} onClick={() => setNuevoExterno("llevar")}><ShoppingBag size={16} /> Para llevar</button>
        <button style={styles.externoBtn} onClick={() => setNuevoExterno("domicilio")}><Bike size={16} /> Domicilio</button>
      </div>
      {cuentas.filter((c) => esExterna(c) && c.estado === "abierta").sort((a, b) => a.ts - b.ts).map((c) => {
        const visual = estadoVisualMesa(c, cuentaOrders(orders, c.id));
        return (
          <button key={c.id} style={styles.externoCard} className="anim-in" onClick={() => enterMesa(c.mesa)}>
            <span style={styles.externoIcon}>{c.tipo === "domicilio" ? <Bike size={18} /> : <ShoppingBag size={18} />}</span>
            <span style={styles.externoInfo}>
              <span style={styles.externoNombre}>{mesaNombre(mesas, c.mesa)}</span>
              <span style={styles.externoSub}>{c.cliente && c.cliente.direccion ? c.cliente.direccion : `desde ${timeLabel(c.ts)}`}</span>
            </span>
            <span style={{ ...styles.mesaCardTag, background: visual.bg, color: visual.color }}>{visual.tag}</span>
          </button>
        );
      })}
    </div>
  );
}

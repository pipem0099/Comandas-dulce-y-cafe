import React from "react";
import { styles } from "../../estilos.js";
import { mantener } from "../../movimiento.jsx";
import { reservaProxima, cuentaCubre, cuentaDeMesa, cuentaOrders, esPorLiberar, estadoVisualMesa, timeLabel } from "../../utilidades.js";

/* Cuadrícula de mesas del piso (las mesas juntas se dibujan como un solo bloque). Tocar abre la mesa; mantener pulsado abre el menú de la mesa. */
export function GrillaMesas({ mesasVisibles, mesas, cuentas, orders, reservas, variosPisos, tocarMesa, setMenuMesa }) {
  return (
    <div className="ancho" style={styles.mesaGrid}>
      {mesasVisibles.length === 0 && (
        <div style={styles.cajaEmptyText}>{variosPisos ? "Este piso todavía no tiene mesas. El administrador las agrega en Mesas." : 'No hay mesas creadas todavía. Toca "Mesas" para agregar la primera.'}</div>
      )}
      {mesasVisibles.map((m) => {
        const cuenta = cuentaDeMesa(cuentas, m.id);
        const visual = estadoVisualMesa(cuenta, cuenta ? cuentaOrders(orders, cuenta.id) : []);
        // Mesas juntas: se dibujan fusionadas en un solo bloque (2, 3… recuadros pegados con una sola cuenta).
        const miembros = cuenta ? mesas.filter((x) => cuentaCubre(cuenta, x.id)) : [];
        if (miembros.length > 1) {
          if (miembros[0].id !== m.id) return null; // el bloque se dibuja una sola vez, en la primera mesa del grupo
          const n = miembros.length;
          const cols = n <= 3 ? n : n === 4 ? 2 : 3;
          return (
            <div key={"fus-" + cuenta.id} className="anim-in" style={{ ...styles.mesaFusion, borderColor: visual.bg }}>
              <div style={{ ...styles.mesaFusionGrid, gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
                {miembros.map((x) => (
                  <button key={x.id} style={styles.mesaFusionTile} onClick={() => tocarMesa(x.id)} {...mantener(() => setMenuMesa(x.id))}>
                    <span style={styles.mesaCardNum}>{x.nombre}</span>
                  </button>
                ))}
              </div>
              <div style={styles.mesaFusionPie}>
                <span style={{ ...styles.mesaCardTag, background: visual.bg, color: visual.color }}>{visual.tag}</span>
                <span style={styles.mesaCardSince}>{n} mesas juntas · {esPorLiberar(cuenta) ? `pagada ${timeLabel(cuenta.pagadaTs)}` : `desde ${timeLabel(cuenta.ts)}`}</span>
              </div>
            </div>
          );
        }
        return (
          <button key={m.id} data-mesa-tile="" className="anim-in" style={styles.mesaCard} onClick={() => tocarMesa(m.id)} {...mantener(() => setMenuMesa(m.id))}>
            <span style={styles.mesaCardNum}>{m.nombre}</span>
            <span style={{ ...styles.mesaCardTag, background: visual.bg, color: visual.color }}>{visual.tag}</span>
            {visual.extra && <span style={styles.mesaCardExtra}>{visual.extra}</span>}
            {!cuenta && (() => { const res = reservaProxima(reservas, m.id); return res ? <span style={{ ...styles.mesaCardExtra, color: "var(--warn-solid)", fontWeight: 700 }}>Reserva {new Date(res.ts).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" })} · {res.nombre}</span> : null; })()}
            {cuenta && <span style={styles.mesaCardSince}>{esPorLiberar(cuenta) ? `pagada ${timeLabel(cuenta.pagadaTs)}` : `desde ${timeLabel(cuenta.ts)}`}</span>}
          </button>
        );
      })}
    </div>
  );
}

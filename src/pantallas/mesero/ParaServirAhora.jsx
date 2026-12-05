import React from "react";
import { Volume2, Check } from "lucide-react";
import { COLOR_NIVEL, haceCuanto, nivelEspera } from "../../tiempos.js";
import { styles } from "../../estilos.js";

/* Lo que ya está listo en cocina o barra y falta llevar a la mesa, agrupado por mesa. Solo dibuja: servir lo hace Mesero. */
export function ParaServirAhora({ paraServirPorMesa, umbralesServir, ahoraServir, enterMesa, servirLinea, servirItem }) {
  if (!(paraServirPorMesa.length > 0)) return null;
  return (
    <div className="ancho" style={styles.paraServirWrap}>
      <div style={styles.paraServirTitulo}><Volume2 size={13} /> PARA SERVIR AHORA</div>
      {paraServirPorMesa.map((g) => (
        <div key={g.mesa} className="anim-in" style={styles.paraServirCard}>
          <div className="ms-servir-cabecera">
            <button style={styles.paraServirMesa} onClick={() => enterMesa(g.mesa)}>{g.nombre} ›</button>
            <span style={{ fontSize: 12, fontWeight: 700, color: COLOR_NIVEL[nivelEspera(g.ts, umbralesServir, ahoraServir)] }}>pedido {haceCuanto(g.ts, ahoraServir)}</span>
          </div>
          {g.lineas.map((l) => (
            <div key={`${l.orderId}-${l.idx}`} style={styles.paraServirLinea}>
              <span style={styles.paraServirTxt}><b>{l.n}×</b> {l.nombre}{l.desde ? <span style={{ ...styles.paraServirFaltan, color: "var(--c-2f6690-t)" }}> · viene de {l.desde}{l.de ? ` (${l.de})` : ""}</span> : null}{l.faltan > 0 ? <span style={styles.paraServirFaltan}> · faltan {l.faltan} en cocina</span> : null}</span>
              <span className="ms-servir-acciones">
                {l.n > 1 && <button style={styles.servirTodasBtn} onClick={() => servirLinea(l.orderId, l.idx)} title="Servir todas las que están listas">Todas ({l.n})</button>}
                <button style={styles.marcarServidoBtn} onClick={() => servirItem(l.orderId, l.idx)}><Check size={12} /> Servir{l.n > 1 ? " 1" : ""}</button>
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

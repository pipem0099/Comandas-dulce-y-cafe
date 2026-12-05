import React from "react";
import { Segmentado } from "../../componentes/Comunes.jsx";
import { pisoDeMesaId } from "../../pisos.js";

/* Pestañas para elegir el piso (con cuántas mesas ocupadas tiene cada uno). */
export function SelectorPisos({ pisos, pisoVista, cuentas, mesas, config, elegirPisoVista }) {
  return (
    <Segmentado className="ancho" ariaLabel="Piso" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "0 16px 10px", WebkitOverflowScrolling: "touch" }}>
      {pisos.map((p) => {
        const activa = pisoVista === p.id;
        const ocupadas = cuentas.filter((c) => c.estado === "abierta" && pisoDeMesaId(mesas, c.mesa, config) === p.id).length;
        return (
          <button key={p.id} role="tab" aria-selected={activa} onClick={() => elegirPisoVista(p.id)}
            style={{ flexShrink: 0, minHeight: 44, padding: "0 16px", borderRadius: 999, fontSize: 14.5, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8, border: "1px solid var(--c-e4dfce-o)", background: activa ? "var(--chip-on-bg)" : "var(--btn2-bg)", color: activa ? "var(--chip-on-fg)" : "var(--btn2-fg)", borderColor: activa ? "transparent" : "var(--btn2-line)" }}>
            {p.nombre}{ocupadas > 0 && <span style={{ fontSize: 12, fontWeight: 800, padding: "1px 7px", borderRadius: 999, background: activa ? "rgba(255,255,255,.25)" : "var(--c-f1ecdd-b)" }}>{ocupadas}</span>}
          </button>
        );
      })}
    </Segmentado>
  );
}

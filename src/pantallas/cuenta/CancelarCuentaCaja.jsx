import React from "react";
import { Ban } from "lucide-react";
import { money } from "../../logica.js";
import { styles } from "../../estilos.js";

/* «Cancelar esta cuenta sin cobrar» (solo administración): pide un motivo obligatorio y confirma. La cancelación en sí la hace CuentaMesa. */
export function CancelarCuentaCaja({ visible, total, confirmando, onConfirmando, motivo, onMotivo, onCancelar }) {
  if (!visible) return null;
  return (
    <div style={styles.cancelarCuentaBox}>
      {confirmando ? (
        <div className="cu-col6">
          <span style={styles.closeConfirmText}>
            Vas a cancelar {money(total)} de esta mesa <b>sin registrar ningún cobro</b>. Esto queda guardado con tu nombre en el historial. Escribe el motivo (obligatorio):
          </span>
          <input
            autoFocus style={styles.editInput} placeholder="Ej: cliente se fue sin pagar, error al abrir la mesa…"
            value={motivo} onChange={(e) => onMotivo(e.target.value)}
          />
          <div className="cu-fila8">
            <button style={styles.cancelEditBtn} onClick={() => { onConfirmando(false); onMotivo(""); }}>Volver</button>
            <button
              style={{ ...styles.sendBtn, flex: 1, background: "var(--danger-solid)", opacity: motivo.trim() ? 1 : 0.4 }}
              disabled={!motivo.trim()} onClick={onCancelar}
            >
              <Ban size={14} /> Confirmar cancelación
            </button>
          </div>
        </div>
      ) : (
        <button style={{ ...styles.inlineLink, color: "var(--c-c1442d-t)" }} onClick={() => onConfirmando(true)}>Cancelar esta cuenta sin cobrar</button>
      )}
    </div>
  );
}

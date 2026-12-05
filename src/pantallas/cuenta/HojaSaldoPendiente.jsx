import React from "react";
import { createPortal } from "react-dom";
import { Clock } from "lucide-react";
import { Hoja } from "../../componentes/Hoja.jsx";
import { money } from "../../logica.js";
import { styles } from "../../estilos.js";
import { mesaNombre } from "../../utilidades.js";

/* Hoja «Dejar saldo pendiente»: pide los datos del cliente y libera la mesa. El estado de los campos y el guardado viven en
   la cuenta (CuentaMesa); aquí solo se dibuja. Si `abierta` es falso no pinta nada. */
export function HojaSaldoPendiente({ abierta, onCerrar, mesas, cuenta, restante, cobrado, cliente, onCliente, clienteListo, guardando, onConfirmar }) {
  if (!abierta) return null;
  const { nombre, telefono, doc, nota } = cliente;
  return createPortal(
    <Hoja onCerrar={onCerrar} ancho={460} gap={12} label="Dejar como saldo pendiente">
        {({ cerrar: cerrarHoja }) => (
          <>
            <div className="ms-hoja-titulo grande">Dejar saldo pendiente</div>
            <div className="ms-hoja-sub detalle">
              {mesaNombre(mesas, cuenta.mesa)} se libera ahora. Lo que falta queda a nombre del cliente y cualquier cajero podrá cobrarlo cuando vuelva.
            </div>
            <div style={styles.saldoCard}>
              <span style={styles.saldoEt}>SALDO QUE QUEDA PENDIENTE</span>
              <span style={styles.saldoMonto}>{money(restante)}</span>
              {cobrado > 0 && <div style={styles.saldoFila}><span>Ya cobrado</span><b className="cu-ok">{money(cobrado)}</b></div>}
            </div>
            <input autoFocus style={styles.editInput} placeholder="Nombre del cliente" maxLength={80} value={nombre} onChange={(e) => onCliente("nombre", e.target.value)} />
            <input style={styles.editInput} placeholder="Teléfono" type="tel" inputMode="tel" maxLength={30} value={telefono} onChange={(e) => onCliente("telefono", e.target.value)} />
            <input style={styles.editInput} placeholder="Cédula o documento (opcional)" maxLength={30} value={doc} onChange={(e) => onCliente("doc", e.target.value)} />
            <input style={styles.editInput} placeholder="Nota (opcional, ej. “vuelve el viernes”)" maxLength={300} value={nota} onChange={(e) => onCliente("nota", e.target.value)} />
            {!clienteListo && <div style={styles.closeConfirmText}>Escribe al menos un nombre, un teléfono o un documento para poder cobrarle después.</div>}
            <button style={{ ...styles.sendBtn, opacity: clienteListo && !guardando ? 1 : 0.4 }} disabled={!clienteListo || guardando} onClick={onConfirmar}>
              <Clock size={15} /> {guardando ? "Guardando…" : "Confirmar y liberar mesa"}
            </button>
            <button style={styles.cancelEditBtn} onClick={cerrarHoja}>Cancelar</button>
          </>
        )}
      </Hoja>,
    document.body
  );
}

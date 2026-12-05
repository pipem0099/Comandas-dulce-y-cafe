import React from "react";
import { Hoja } from "../../componentes/Hoja.jsx";
import { styles } from "../../estilos.js";
import { mesaNombre } from "../../utilidades.js";

/* Hoja «ya pagó»: liberar la mesa o seguir pidiendo. Solo dibuja; liberar y entrar a la mesa los hace Mesero. */
export function HojaLiberarMesa({ liberarCuenta, setLiberarCuenta, mesas, liberarMesa, enterMesa }) {
  if (!liberarCuenta) return null;
  return (
            <Hoja onCerrar={() => setLiberarCuenta(null)} ancho={440} gap={12} label="Liberar mesa">
    {({ cerrar: cerrarHoja }) => (
    <>
                <div className="ms-hoja-titulo grande">{mesaNombre(mesas, liberarCuenta.mesa)} ya pagó</div>
                <div className="ms-hoja-sub detalle">La cuenta está cobrada y la mesa sigue ocupada hasta que se libere. Libérala cuando el cliente ya se haya ido.</div>
                <button style={styles.sendBtn} onClick={() => liberarMesa(liberarCuenta)}>Liberar mesa</button>
                <button style={styles.cancelEditBtn} onClick={() => { const m = liberarCuenta.mesa; setLiberarCuenta(null); enterMesa(m); }}>Siguen aquí · pedir más</button>
                <button style={styles.cancelEditBtn} onClick={cerrarHoja}>Cancelar</button>
              </>
    )}
    </Hoja>
  );
}

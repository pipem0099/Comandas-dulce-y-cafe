import React from "react";
import { HojaSonido } from "../../componentes/HojaSonido.jsx";
import { guardarAvisosMesero, playBeep } from "../../avisos.js";

/* «Avisos de platos listos»: sonido y tono de este dispositivo, y de qué mesas avisar. Solo dibuja; el aviso en sí lo da Mesero. */
const ALCANCES = [
  ["todas", "Todas las mesas", "Suena y aparece en «Para servir ahora» todo lo que cocina deje listo, sea de quien sea la mesa. Útil si todos atienden todo."],
  ["mias", "Solo mis mesas", "Solo lo de las cuentas que abriste tú (y lo que hay que entregar en el piso donde estás). Útil con varios meseros."],
];

export function HojaAvisosMesero({ sonido, setSonido, avisos, setAvisos, onCerrar }) {
  return (
    <HojaSonido titulo="Avisos de platos listos" ayudaActivar="Activar el sonido de platos listos" sonido={sonido} setSonido={setSonido} onCerrar={onCerrar}>
      <div className="hs-opciones" role="group" aria-label="De qué mesas avisar">
        <div className="hs-opcion-titulo">¿De qué mesas te avisamos?</div>
        {ALCANCES.map(([id, nombre, ayuda]) => (
          <button key={id} type="button" className="hs-opcion" aria-pressed={avisos.alcance === id} onClick={() => setAvisos(guardarAvisosMesero({ alcance: id }))}>
            <span className="hs-opcion-nombre">{nombre}</span>
            <span className="hs-opcion-ayuda">{ayuda}</span>
          </button>
        ))}
      </div>
      <button type="button" className="hs-probar" onClick={() => { playBeep(); try { if (navigator.vibrate) navigator.vibrate([120, 80, 120]); } catch (e) {} }}>Probar el aviso</button>
    </HojaSonido>
  );
}

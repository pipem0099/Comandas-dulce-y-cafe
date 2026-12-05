import React from "react";
import { Check } from "lucide-react";
import { Hoja } from "./Hoja.jsx";
import { Interruptor } from "./FilasIos.jsx";
import { TONOS, guardarSonido, playTono } from "../avisos.js";

/* Hoja para el sonido de los avisos de ESTE dispositivo: se activa o se silencia y se elige el tono (tocar un tono lo suena).
   La usan Cocina (pedidos nuevos) y Mesero (platos listos para servir). `children` deja agregar opciones propias de cada pantalla
   debajo de los tonos (en el mesero, de qué mesas avisar). */
export function HojaSonido({ titulo, ayudaActivar, sonido, setSonido, onCerrar, children }) {
  return (
    <Hoja onCerrar={onCerrar} ancho={420} gap={10} label={titulo} z={90} centro>
      {({ cerrar }) => (
        <>
          <div className="ms-hoja-titulo">{titulo}</div>
          <div className="hs-fila-activar">
            <span className="hs-activar-texto">Sonido activado</span>
            <Interruptor valor={!sonido.silencio} onChange={(v) => setSonido(guardarSonido({ silencio: !v }))} etiqueta={ayudaActivar || "Activar el sonido"} />
          </div>
          <div className={sonido.silencio ? "hs-tonos apagado" : "hs-tonos"}>
            {TONOS.map((t) => (
              <button key={t.id} type="button" className="hs-tono" disabled={sonido.silencio} aria-pressed={sonido.tono === t.id}
                onClick={() => { setSonido(guardarSonido({ tono: t.id })); playTono(t.id); }}>
                <span className="hs-tono-textos">
                  <span className="hs-tono-nombre">{t.nombre}</span>
                  <span className="hs-tono-nota">{t.nota}</span>
                </span>
                {sonido.tono === t.id && <Check size={18} color="var(--accent)" aria-hidden="true" />}
              </button>
            ))}
          </div>
          {children}
          <div className="hs-pie">Se guarda en este dispositivo. Toca un tono para escucharlo.</div>
          <button type="button" onClick={cerrar} className="hs-listo">Listo</button>
        </>
      )}
    </Hoja>
  );
}

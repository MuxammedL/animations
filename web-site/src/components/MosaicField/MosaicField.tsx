/*
 * Mosaic Field
 * Referans: chande-field.js. Yeşil palette 7 dikey sütun yukarı doğru akar (her biri bir
 * "çekilme" eğrisiyle, merkezden dışa gecikmeli); görüntü kabartmalı, düğmeli mozaik
 * tuğlalarına bölünür. İmleç tuğlaları iter / küçültür / dalgalandırır (5 hazır mod).
 * Shader: ./fieldShader.ts · renderer: ./fieldGl.ts
 */
import { useEffect, useRef, useState } from "react";
import { createField, HOVER_PRESETS } from "./fieldGl";
import "./MosaicField.css";

export default function MosaicField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<ReturnType<typeof createField>>(null);
  const [preset, setPreset] = useState("lens");
  const presetRef = useRef(preset);

  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);

  useEffect(() => {
    const f = createField(canvasRef.current!, () => presetRef.current);
    fieldRef.current = f;
    f?.playIntro();
    return () => f?.destroy();
  }, []);

  return (
    <main className="mosaic-field">
      <div className="mosaic-field__stage">
        <canvas ref={canvasRef} className="mosaic-field__canvas" />
        <div className="mosaic-field__copy">
          <h1>
            Grow
            <br />
            together
          </h1>
          <p>Hover the mosaic. Pick how the tiles react to the cursor.</p>
        </div>
      </div>
      <div className="mosaic-field__ui">
        {Object.entries(HOVER_PRESETS).map(([key, p]) => (
          <button key={key} type="button" className={key === preset ? "is-active" : ""} onClick={() => setPreset(key)}>
            {p.label}
          </button>
        ))}
        <button type="button" onClick={() => fieldRef.current?.playIntro()}>
          Replay intro
        </button>
      </div>
    </main>
  );
}

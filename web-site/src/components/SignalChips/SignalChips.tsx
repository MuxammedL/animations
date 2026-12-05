/*
 * Signal Chips
 * Referans: chande-chips.js. İki yuvarlak çerçevede canlı ikonlar:
 * sarı = sinyal dalgası (imleçle çekilebilen lastik çizgi), yeşil = ifade değiştiren ağız
 * (scroll ile gülümser, imleci takip eder, yaklaşınca ısırır). Aşağıdan ifade seçilir.
 * Mantık: ./chips.ts
 */
import { useEffect, useRef, useState } from "react";
import { mountChips, PRESETS } from "./chips";
import "./SignalChips.css";

export default function SignalChips() {
  const yellowRef = useRef<HTMLSpanElement>(null);
  const greenRef = useRef<HTMLSpanElement>(null);
  const [preset, setPreset] = useState("grin");
  const presetRef = useRef(preset);

  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);

  useEffect(() => mountChips(yellowRef.current!, greenRef.current!, () => presetRef.current), []);

  return (
    <main className="signal-chips">
      <section className="signal-chips__space">
        <p>Scroll down: the mouth smiles as it rises</p>
      </section>
      <section className="signal-chips__stage">
        <h2>
          Stay
          <span className="signal-chips__chip signal-chips__chip--yellow" ref={yellowRef} />
          connected
          <br />
          and
          <span className="signal-chips__chip signal-chips__chip--green" ref={greenRef} />
          smile
        </h2>
        <p>Run the cursor across the yellow line to pluck it. Bring it close to the mouth and it bites.</p>
        <div className="signal-chips__presets">
          {Object.entries(PRESETS).map(([key, p]) => (
            <button key={key} type="button" className={key === preset ? "is-active" : ""} onClick={() => setPreset(key)}>
              {p.label}
            </button>
          ))}
        </div>
      </section>
      <section className="signal-chips__space" />
    </main>
  );
}

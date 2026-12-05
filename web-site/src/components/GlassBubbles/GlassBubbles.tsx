/*
 * Glass Bubbles
 * Referans: giats.me hero. Koyu ipek arka plan üzerinde yerçekimsiz süzülen küreler: cam (HDR yansımalı,
 * arkadaki ipeği kırar), mürekkep siyahı ve 5 saniyede bir renk değiştirenler. İmleç kürelerin arasından
 * geçerken onları iter. Fizik rapier yerine kendi küçük çözücümüz: ./bubbles.ts
 */
import { useEffect, useRef } from "react";
import { mountBubbles } from "./bubbles";
import "./GlassBubbles.css";

export default function GlassBubbles() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountBubbles(hostRef.current!), []);

  return (
    <section className="glass-bubbles">
      <div className="glass-bubbles__canvas" ref={hostRef} />
      <div className="glass-bubbles__content">
        <h1>
          Glass
          <br />
          &amp; ink
        </h1>
        <p>Move the cursor through the bubbles</p>
      </div>
    </section>
  );
}

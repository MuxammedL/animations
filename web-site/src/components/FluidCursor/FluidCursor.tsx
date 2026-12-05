/*
 * Fluid Cursor
 * Referans: giats.me imleci. İmleç arkasında akışkan bir mürekkep izi bırakır:
 * hız ve mürekkep küçük bir Navier–Stokes simülasyonuyla girdap yapıp dağılır.
 * Canvas sayfanın üstünde, siyah zeminli ve mix-blend-mode: difference;
 * böylece iz açık zeminde koyu, koyu zeminde açık görünür (renkleri tersine çevirir).
 * Simülasyon: ./fluidSim.ts (saf three.js render target'ları).
 */
import { useEffect, useRef } from "react";
import "./FluidCursor.css";
import { createFluid } from "./fluidSim";

export default function FluidCursor() {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => createFluid(canvasRef.current!, rootRef.current!), []);

  return (
    <section className="fluid-cursor" ref={rootRef}>
      <div className="fluid-cursor__content">
        <p className="fluid-cursor__eyebrow">Move your cursor</p>
        <h1>
          Ink that
          <br />
          <b>follows you</b>
        </h1>
        <div className="fluid-cursor__dark">
          <p>The trail flips the colors under it, so it shows on light and dark areas alike.</p>
        </div>
      </div>
      <div className="fluid-cursor__canvas" ref={canvasRef} />
    </section>
  );
}

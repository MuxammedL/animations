/*
 * Watching Eye
 * Referans: chande-eye.js (Intro bölümündeki göz). Saf SVG: krem renkli badem göz,
 * göz kapağı kenarında kırpılan siyah bebek. Scroll ile ekrana girince açılır, etrafa
 * bakar, sonra imleci takip edip ara sıra kırpar. İmleç üstündeyken sürekli kırpar.
 * Mantık: ./eye.ts
 */
import { useEffect, useRef } from "react";
import { mountEye } from "./eye";
import "./WatchingEye.css";

export default function WatchingEye() {
  const eyeRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountEye(eyeRef.current!), []);

  return (
    <main className="watching-eye">
      <section className="watching-eye__space">
        <p>Scroll down, something is waking up</p>
      </section>
      <section className="watching-eye__stage">
        <h2>
          We see
          <span className="watching-eye__pill">
            <span className="watching-eye__box" ref={eyeRef} />
          </span>
          everything
        </h2>
        <p>Move the cursor around. Hover the eye to make it blink. Stay still and it looks around.</p>
      </section>
    </main>
  );
}

/*
 * Poster Stack
 * Referans: chande-poster.js + paper-stack.js. Scroll ettikçe posterler birer birer masaya
 * uçar: kağıt havada kıvrılır, köşesinden değip düzleşir; alttaki sayfalar darbeyle kenarından
 * kalkar, kayar ve durulur. Son sayfadan sonra renk halkaları ekranı kaplar.
 * Çalışma zamanı: ./paperStack.ts
 */
import { useEffect, useRef } from "react";
import { mountStack, type SheetDef } from "./paperStack";
import { lenis } from "../../lenis";
import "./PosterStack.css";

const SHEETS: SheetDef[] = [
  { src: "/photos/photo1.jpg", x: -0.12, y: 0.02, rot: -6 },
  { src: "/photos/photo4.jpg", x: 0.14, y: -0.04, rot: 5, from: 150 },
  { src: "/photos/photo2.jpg", x: -0.02, y: 0.05, rot: -2, from: 300 },
  { src: "/photos/photo6.jpg", x: 0.2, y: 0.06, rot: 9, from: 20 },
  { src: "/photos/photo5.jpg", x: -0.2, y: -0.05, rot: -10, from: 200 },
  { src: "/photos/photo3.jpg", x: 0.03, y: 0, rot: 3, from: 90 },
];
const PER_SHEET = 90; // svh scroll / adım

export default function PosterStack() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const st = mountStack(stageRef.current!, SHEETS, "#fffef8");
    section.style.setProperty("--steps", String(st.steps));
    const read = () => {
      const r = section.getBoundingClientRect();
      const max = section.offsetHeight - innerHeight;
      st.setHead(max > 0 ? (clamp(-r.top / max) * st.steps) : 0);
    };
    read();
    const off = lenis.on("scroll", read);
    addEventListener("scroll", read, { passive: true });
    return () => {
      off();
      removeEventListener("scroll", read);
      st.destroy();
    };
  }, []);

  return (
    <main className="poster-stack">
      <section className="poster-stack__intro">
        <h1>
          Drop the
          <br />
          posters
        </h1>
        <p>Scroll: each sheet flies in, curls and lands on the pile.</p>
      </section>
      <section className="poster-stack__section" ref={sectionRef} style={{ height: `calc(100svh + ${PER_SHEET}svh * var(--steps, ${SHEETS.length + 1}))` }}>
        <div className="poster-stack__stage" ref={stageRef} />
      </section>
      <section className="poster-stack__end">
        <p>End</p>
      </section>
    </main>
  );
}

function clamp(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/*
 * Peek Circles
 * Referans: chande-circles.js ("About" bölümündeki 3 daire). İmleci cam bir damla izler;
 * bir dairenin üzerine gelince damla şişer ve içinden BAŞKA bir görsel görünür: ortası düz,
 * kenarı küçülen mozaik hücrelerine dağılır. Damla merkeze girince çizgili halka döner.
 * Mantık: ./peek.ts (damla bu projeye özgü sade bir uygulamadır)
 */
import { useEffect, useRef } from "react";
import { mountPeek, PEEK } from "./peek";
import "./PeekCircles.css";

const CIRCLES = [
  { title: "Learn", core: "/photos/photo1.jpg", peek: "/photos/photo4.jpg", tint: "35,108,60" },
  { title: "Make", core: "/photos/photo5.jpg", peek: "/photos/photo3.jpg", tint: "24,34,32" },
  { title: "Share", core: "/photos/photo6.jpg", peek: "/photos/photo2.jpg", tint: "196,255,107" },
];

// çizgili halka: 120 radyal çizgi
const TICKS = Array.from({ length: 120 }, (_, i) => i * 3);

export default function PeekCircles() {
  const sectionRef = useRef<HTMLElement>(null);
  const blobRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountPeek(sectionRef.current!, blobRef.current!), []);

  return (
    <main className="peek-circles">
      <section className="peek-circles__section" ref={sectionRef}>
        <h2>
          Look
          <br />
          closer
        </h2>
        <div className="peek-circles__row">
          {CIRCLES.map((c) => (
            <figure key={c.title} className="peek-circles__circle" data-tint={c.tint}>
              <svg className="peek-circles__ring" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="49.6" />
              </svg>
              <svg className="peek-circles__tex" viewBox="0 0 100 100" aria-hidden="true">
                {TICKS.map((a) => (
                  <line key={a} x1="50" y1="2.5" x2="50" y2={a % 30 === 0 ? 11 : 8} transform={`rotate(${a} 50 50)`} />
                ))}
              </svg>
              <img className="peek-circles__core" src={c.core} alt="" />
              <img className="peek-circles__peek" src={c.peek} alt="" />
              <canvas aria-hidden="true" />
              <figcaption>{c.title}</figcaption>
            </figure>
          ))}
        </div>
        <p>Move the cursor over the circles: a glass drop swells and shows what is behind each picture.</p>

        <div className="peek-circles__blob" ref={blobRef} aria-hidden="true">
          {Array.from({ length: PEEK.trail }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </section>
    </main>
  );
}

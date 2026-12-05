/*
 * Sliding Tiles
 * Referans: giats.me hero maskesi. Görselin üstünde sayfa renginde bir SVG katman
 * var; katmandaki dikdörtgen DELİKLERDEN görsel görünür. Delikler bir kaydırmalı
 * bulmaca gibi: her turda rastgele 1–8 grup seçilir, her gruptaki 1–3 kare boş
 * komşu hücreye (sol / sağ / yukarı / aşağı) kayar. Gruplar sırayla, gruptaki
 * kareler aynı anda hareket eder; tur bitince yeni tur kurulur.
 * Üzerine gelince katman kaybolur ve görselin tamamı görünür.
 * Altta "Scroll Down" yazısı sonsuz kayan bant (dolu / kontur dönüşümlü).
 */
import { gsap } from "gsap";
import { useEffect, useMemo, useRef } from "react";
import "./SlidingTiles.css";

type Tile = { index: number; x: string; y: string };

// Masaüstü: 6 × 2 ızgara, 7 delik
const DESKTOP: Tile[] = [
  { index: 0, x: "0.00%", y: "50.00%" },
  { index: 1, x: "16.67%", y: "0.00%" },
  { index: 2, x: "33.34%", y: "0.00%" },
  { index: 3, x: "50.01%", y: "0.00%" },
  { index: 4, x: "66.68%", y: "50.00%" },
  { index: 5, x: "83.35%", y: "50.00%" },
  { index: 6, x: "33.34%", y: "50.00%" },
];
// Mobil: 5 × 5 ızgara, 11 delik
const MOBILE: Tile[] = [
  { index: 0, x: "0.00%", y: "0.00%" },
  { index: 1, x: "20.00%", y: "0.00%" },
  { index: 2, x: "60.00%", y: "0.00%" },
  { index: 3, x: "20.00%", y: "20.00%" },
  { index: 4, x: "80.00%", y: "20.00%" },
  { index: 5, x: "20.00%", y: "40.00%" },
  { index: 6, x: "60.00%", y: "40.00%" },
  { index: 7, x: "40.00%", y: "60.00%" },
  { index: 8, x: "80.00%", y: "60.00%" },
  { index: 9, x: "20.00%", y: "80.00%" },
  { index: 10, x: "60.00%", y: "80.00%" },
];

type Dir = "left" | "right" | "up" | "down";
const step = (t: Tile, dir: Dir, w: number, h: number) => {
  const x = parseFloat(t.x);
  const y = parseFloat(t.y);
  if (dir === "left") t.x = `${(x - w).toFixed(2)}%`;
  if (dir === "right") t.x = `${(x + w).toFixed(2)}%`;
  if (dir === "up") t.y = `${(y - h).toFixed(2)}%`;
  if (dir === "down") t.y = `${(y + h).toFixed(2)}%`;
};
const same = (a: Tile, b: Tile) => a.x === b.x && a.y === b.y;

// Bir tur hamle planla: rastgele gruplar, her grupta boş komşuya kayan kareler.
// `tiles` yerinde güncellenir (bir sonraki tur buradan devam eder).
function planMoves(tiles: Tile[], w: number, h: number) {
  const groups: Tile[][] = [];
  const groupCount = Math.floor(8 * Math.random()) + 1;
  for (let g = 0; g < groupCount; g++) {
    const moved: Tile[] = [];
    const size = Math.floor(3 * Math.random()) + 1;
    for (let k = 0; k < size; k++) {
      const pick = k === 0 || moved.length === 0 ? Math.floor(Math.random() * tiles.length) : tiles.findIndex((_, i) => !moved.some((m) => m.index === i));
      if (pick === -1) break;
      const probe = { ...tiles[pick] };
      const original = { ...tiles[pick] };
      let done = false;
      (["left", "right", "up", "down"] as Dir[]).forEach((dir) => {
        if (done) return;
        step(probe, dir, w, h);
        const x = parseFloat(probe.x);
        const y = parseFloat(probe.y);
        if (x > -0.5 && x < 90 && y > -0.5 && y < 90 && !tiles.some((t) => same(t, probe))) {
          done = true;
          moved.push({ ...probe });
          Object.assign(tiles[probe.index], probe);
        } else Object.assign(probe, original);
      });
    }
    if (moved.length) groups.push(moved);
  }
  return groups;
}

export default function SlidingTiles() {
  const mobile = useMemo(() => window.innerWidth < 812, []);
  const initial = mobile ? MOBILE : DESKTOP;
  const w = mobile ? 20 : 16.67;
  const h = mobile ? 20 : 50;

  const rectRefs = useRef<SVGRectElement[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tiles = initial.map((t) => ({ ...t }));
    let tl: gsap.core.Timeline | null = null;

    const play = () => {
      const groups = planMoves(tiles, w, h);
      tl = gsap.timeline({ onComplete: play });
      groups.forEach((group, gi) => {
        group.forEach((t, ti) => {
          const vars = { ease: "power2.inOut", duration: 1, attr: { x: t.x, y: t.y } };
          if (gi === 0 && ti === 0) tl!.to(rectRefs.current[t.index], { ...vars, delay: 2 }, 0);
          else if (ti === 0) tl!.to(rectRefs.current[t.index], vars, ">"); // yeni grup: öncekinden sonra
          else tl!.to(rectRefs.current[t.index], vars, "<"); // aynı grup: birlikte
        });
      });
    };
    play();

    // Sonsuz bant: içerik kendi genişliğinin 2/3'ü kadar sola kaydırılıp 0'a döner
    const m = marqueeRef.current!;
    const total = m.getBoundingClientRect().width;
    const item = (m.children[0] as HTMLElement).getBoundingClientRect().width;
    gsap.set(m, { xPercent: -((2 * item) / total) * 100 });
    const marquee = gsap.to(m, { ease: "none", duration: 5, xPercent: 0, repeat: -1 });

    return () => {
      tl?.kill();
      marquee.kill();
    };
  }, [initial, w, h]);

  const hover = (visible: boolean) => gsap.to(svgRef.current, { autoAlpha: visible ? 1 : 0 });

  return (
    <section className="sliding-tiles">
      <div className="sliding-tiles__top">
        <h2>
          Moving
          <br />
          <b>Window Tiles</b>
        </h2>
        <p>Holes in the cover slide like a sliding puzzle. Hover the frame to see the whole picture.</p>
      </div>

      <div className="sliding-tiles__frame">
        <img src="/photos/photo4.jpg" alt="" />
        <div className="sliding-tiles__svg" onMouseEnter={() => hover(false)} onMouseLeave={() => hover(true)}>
          <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            {/* sayfa renginde örtü, maske ile delinmiş */}
            <rect className="sliding-tiles__cover" x="0" y="0" width="100%" height="100.3%" />
            <mask id="sliding-tiles-mask" x="0" y="0">
              <rect fill="#fff" x="0" y="0" width="100%" height="100.3%" />
              {initial.map((t) => (
                <rect
                  key={t.index}
                  ref={(el) => {
                    if (el) rectRefs.current[t.index] = el;
                  }}
                  x={t.x}
                  y={t.y}
                  width={`${w}%`}
                  height={`${h}%`}
                />
              ))}
            </mask>
          </svg>
        </div>
      </div>

      <div className="sliding-tiles__marquee">
        <div ref={marqueeRef}>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className={i % 2 === 0 ? "is-stroke" : ""}>
              <span>Scroll Down</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

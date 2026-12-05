/*
 * Scroll Tilt
 * Referans: chande-tilt.js. Büyük başlık grubu scroll hızıyla eğilir ve yay gibi
 * yaylanarak geri döner (Awwwards'ta sık görülen skew-on-scroll).
 * Scroll hızı (px/s) × strength -> hedef açı (±max). Her SATIR sönümlü bir yay;
 * lineLag > 0 ise satır i, satır i-1'i takip eder -> dalga yukarıdan aşağı yayılır.
 * Aşağı scroll: sağa aşağı eğilir, yukarı scroll: tersi.
 */
import { useEffect, useRef, useState } from "react";
import "./ScrollTilt.css";

type Origin = "left" | "center" | "right";
type Preset = {
  strength: number; // derece / (1000 px/s)
  max: number; // hedef açı sınırı (derece)
  stiffness: number; // büyük = hızlı geri döner
  damping: number; // küçük = çok yaylanır
  lineLag: number; // 0 = grup tek blok · 1 = satırlar birbirini takip eder (dalga)
  origin: Origin; // grubun ortak dönme noktası
  rotate: number;
  skew: number;
  drag: number; // derece başına aşağı kayma (px)
  stretch: number; // derece başına dikey uzama
};

const PRESETS: Record<string, Preset> = {
  hinge: { strength: 1.6, max: 6, stiffness: 140, damping: 11, lineLag: 0, origin: "left", rotate: 1, skew: 0, drag: 0, stretch: 0 },
  pendulum: { strength: 1.4, max: 5, stiffness: 70, damping: 4.5, lineLag: 0, origin: "center", rotate: 1, skew: 0, drag: 0, stretch: 0 },
  jelly: { strength: 2.2, max: 8, stiffness: 160, damping: 9, lineLag: 0.35, origin: "center", rotate: 0, skew: 1, drag: 0.6, stretch: 0.012 },
  rope: { strength: 1.8, max: 6, stiffness: 120, damping: 8, lineLag: 0.8, origin: "left", rotate: 1, skew: 0, drag: 1.2, stretch: 0 },
  heavy: { strength: 1.2, max: 4, stiffness: 45, damping: 14, lineLag: 0.2, origin: "left", rotate: 1, skew: 0.3, drag: 0.8, stretch: 0 },
  snap: { strength: 2.4, max: 3.5, stiffness: 420, damping: 9, lineLag: 0, origin: "left", rotate: 1, skew: 0.4, drag: 0, stretch: 0 },
};

const LINES = ["Three days", "of design,", "code &", "community"];

type Line = { el: HTMLElement; x: number; v: number };

export default function ScrollTilt() {
  const groupRefs = useRef<HTMLDivElement[]>([]);
  const [presetName, setPresetName] = useState("hinge");
  const configRef = useRef<Preset>(PRESETS.hinge);

  useEffect(() => {
    configRef.current = PRESETS[presetName];
    // dönme noktası preset'e bağlı: yeniden ölç
    window.dispatchEvent(new Event("scroll-tilt:origin"));
  }, [presetName]);

  useEffect(() => {
    const groups = groupRefs.current.filter(Boolean).map((el) => ({
      el,
      on: false,
      lines: [...el.children].map((c) => ({ el: c as HTMLElement, x: 0, v: 0 })) as Line[],
    }));

    let raf = 0;
    let lastY = window.scrollY;
    let lastT = 0;
    let velocity = 0;
    const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

    function paint(line: Line) {
      const c = configRef.current;
      const a = line.x;
      const parts: string[] = [];
      if (c.drag) parts.push(`translate3d(0, ${(Math.abs(a) * c.drag).toFixed(2)}px, 0)`);
      if (c.rotate) parts.push(`rotate(${(a * c.rotate).toFixed(3)}deg)`);
      if (c.skew) parts.push(`skewY(${(a * c.skew).toFixed(3)}deg)`);
      if (c.stretch) parts.push(`scaleY(${(1 + Math.abs(a) * c.stretch).toFixed(4)})`);
      line.el.style.transform = parts.join(" ");
    }

    // Tüm satırlar grubun AYNI noktası etrafında döner (sol / orta / sağ kenar,
    // yüksekliğin ortası): lineLag = 0 iken grup tek parça gibi eğilir.
    function setOrigin(g: (typeof groups)[number]) {
      const c = configRef.current;
      const W = g.el.offsetWidth;
      const H = g.el.offsetHeight;
      const px = { left: 0, center: W / 2, right: W }[c.origin];
      g.lines.forEach((ln) => {
        const x = px - ln.el.offsetLeft;
        const y = H / 2 - ln.el.offsetTop;
        ln.el.style.transformOrigin = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      });
    }

    function frame(t: number) {
      raf = 0;
      const c = configRef.current;
      const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 1 / 60;
      lastT = t;
      const y = window.scrollY;
      velocity += ((y - lastY) / dt - velocity) * Math.min(1, dt * 18);
      lastY = y;
      const target = clamp((velocity / 1000) * c.strength, -c.max, c.max);

      let moving = Math.abs(velocity) > 2;
      for (const g of groups) {
        if (!g.on) continue;
        g.lines.forEach((ln, i) => {
          const goal = i === 0 ? target : target + (g.lines[i - 1].x - target) * c.lineLag;
          const acc = -c.stiffness * (ln.x - goal) - c.damping * ln.v;
          ln.v += acc * dt;
          ln.x += ln.v * dt;
          if (Math.abs(ln.x) > 0.002 || Math.abs(ln.v) > 0.002) moving = true;
          else {
            ln.x = 0;
            ln.v = 0;
          }
          paint(ln);
        });
      }
      if (moving && groups.some((g) => g.on)) raf = requestAnimationFrame(frame);
      else lastT = 0;
    }

    const kick = () => {
      if (!raf && groups.some((g) => g.on)) {
        lastY = window.scrollY;
        raf = requestAnimationFrame(frame);
      }
    };

    const reorigin = () => groups.forEach(setOrigin);
    groups.forEach(setOrigin);
    const ro = new ResizeObserver(reorigin);
    groups.forEach((g) => ro.observe(g.el));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const g = groups.find((x) => x.el === e.target);
          if (g) g.on = e.isIntersecting;
        });
        kick();
      },
      { rootMargin: "20% 0px" },
    );
    groups.forEach((g) => io.observe(g.el));
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("scroll-tilt:origin", reorigin);

    return () => {
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("scroll-tilt:origin", reorigin);
      cancelAnimationFrame(raf);
      groups.forEach((g) => g.lines.forEach((ln) => ln.el.style.removeProperty("transform")));
    };
  }, []);

  return (
    <main className="scroll-tilt">
      <div className="scroll-tilt__presets">
        {Object.keys(PRESETS).map((name) => (
          <button key={name} className={name === presetName ? "is-active" : ""} onClick={() => setPresetName(name)}>
            {name}
          </button>
        ))}
      </div>

      <section className="scroll-tilt__intro">
        <p>Scroll fast, then stop</p>
      </section>

      {[0, 1, 2].map((block) => (
        <section className="scroll-tilt__block" key={block}>
          <span className="scroll-tilt__label">0{block + 1} / Agenda</span>
          <div
            className="scroll-tilt__title"
            ref={(el) => {
              if (el) groupRefs.current[block] = el;
            }}
          >
            {LINES.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        </section>
      ))}

      <section className="scroll-tilt__intro">
        <p>End</p>
      </section>
    </main>
  );
}

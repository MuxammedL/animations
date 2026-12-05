/*
 * Dock Loader
 * Referans: chande-loading.js. Ortada 4 hücreli bir yükleme çubuğu; kelimeler yeşil bloklarla
 * açılır, yüzde duraklamalı bir eğriyle dolar, sonra çubuk yukarı kayıp sitenin HEADER'ına
 * dönüşür (renkler değişir, yazılar döner, menü açılır) ve dither'lı koyu zemin aşağı çekilir.
 * Tüm adımlar tek saate bağlı: alttaki kaydırıcıyla ileri / geri sarılabilir.
 * Zaman çizelgesi: ./loader.ts
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { buildLoader, LOADER_DURATION } from "./loader";
import { ditherTile } from "../ColumnCurtain/dither";
import "./DockLoader.css";

// kelimelere böl: her kelime = yazı + süpürme bloğu
const W = ({ t }: { t: string }) =>
  t.split(" ").map((w, i) => (
    <span key={i}>
      {i > 0 && " "}
      <span className="dock-loader__w">
        <span className="dock-loader__wt">{w}</span>
        <span className="dock-loader__wb" />
      </span>
    </span>
  ));
const Line = ({ children }: { children: ReactNode }) => <span className="dock-loader__line">{children}</span>;

function clock() {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Lisbon" }).format(new Date());
}

export default function DockLoader() {
  const rootRef = useRef<HTMLDivElement>(null);
  const ctl = useRef<{ apply: (T: number) => boolean; destroy: () => void } | null>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const timeRef = useRef(0);

  useEffect(() => {
    const r = rootRef.current!;
    const q = <T extends HTMLElement>(s: string) => r.querySelector<T>(s)!;
    const c = buildLoader({
      bar: q(".dock-loader__bar"),
      brand: q(".dock-loader__cell--brand"),
      track: q(".dock-loader__cell--track"),
      fill: q(".dock-loader__fill"),
      nav1: q(".dock-loader__cell--nav1"),
      nav2: q(".dock-loader__cell--nav2"),
      menu: q(".dock-loader__menu"),
      backdrop: q(".dock-loader__backdrop"),
      pct: q(".dock-loader__pct"),
      brandFlip: q(".dock-loader__cell--brand .dock-loader__flip-in"),
      navFlips: [...r.querySelectorAll<HTMLElement>(".dock-loader__navlink .dock-loader__flip-in")],
      words: [...r.querySelectorAll<HTMLElement>(".dock-loader__w")].filter((w) => !w.closest(".dock-loader__face--after")),
    });
    ctl.current = c;
    c.apply(0);
    const tick = () => clockRef.current && (clockRef.current.textContent = `${clock()} GMT+0`);
    tick();
    const id = setInterval(tick, 10000);
    return () => {
      clearInterval(id);
      c.destroy();
    };
  }, []);

  // oynatma: tek saat ilerler, kaydırıcı aynı değeri gösterir
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const T = Math.min(LOADER_DURATION, timeRef.current + (now - last));
      last = now;
      timeRef.current = T;
      ctl.current?.apply(T);
      setTime(T);
      if (T < LOADER_DURATION) raf = requestAnimationFrame(frame);
      else setPlaying(false);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const seek = (T: number) => {
    setPlaying(false);
    timeRef.current = T;
    ctl.current?.apply(T);
    setTime(T);
  };
  const replay = () => {
    timeRef.current = 0;
    ctl.current?.apply(0);
    setTime(0);
    setPlaying(true);
  };

  return (
    <main className="dock-loader" ref={rootRef}>
      <section className="dock-loader__page">
        <h1>
          Built in
          <br />
          the open
        </h1>
        <img src="/photos/photo3.jpg" alt="" />
      </section>

      <div className="dock-loader__backdrop" style={{ backgroundImage: ditherTile("#182220", 8) }} />

      <div className="dock-loader__bar">
        <div className="dock-loader__cell dock-loader__cell--brand">
          <span className="dock-loader__brand">
            <span className="dock-loader__logo" />
            <span className="dock-loader__t">
              <Line>
                <W t="NORTH" />
              </Line>
              <Line>
                <W t="STUDIO" />
              </Line>
            </span>
          </span>
          <span className="dock-loader__flip dock-loader__flip--2" style={{ "--fh": "var(--l2)" } as CSSProperties}>
            <span className="dock-loader__flip-in">
              <span className="dock-loader__face dock-loader__t">
                <Line>
                  <W t="LOADING" />
                </Line>
                <Line>
                  <span className="dock-loader__pct">0%</span>
                </Line>
              </span>
              <span className="dock-loader__face dock-loader__face--after dock-loader__t">
                <Line>LISBON</Line>
                <Line>
                  <span ref={clockRef} />
                </Line>
              </span>
            </span>
          </span>
        </div>
        <div className="dock-loader__cell dock-loader__cell--track">
          <div className="dock-loader__fill" />
        </div>
        {[
          ["01", "WORK IN PROGRESS", "GALLERY"],
          ["02", "PLAY & BUILD", "ABOUT"],
        ].map(([num, during, after], i) => (
          <div key={num} className={`dock-loader__cell dock-loader__cell--nav dock-loader__cell--nav${i + 1}`}>
            <span className="dock-loader__navlink">
              <span className="dock-loader__t">
                <W t={num} />
              </span>
              <span className="dock-loader__flip" style={{ "--fh": "var(--l1)" } as CSSProperties}>
                <span className="dock-loader__flip-in">
                  <span className="dock-loader__face dock-loader__t">
                    <W t={during} />
                  </span>
                  <span className="dock-loader__face dock-loader__face--after dock-loader__t">{after}</span>
                </span>
              </span>
            </span>
          </div>
        ))}
        <button type="button" className="dock-loader__menu" aria-label="Menu">
          <i />
          <i />
          <i />
        </button>
      </div>

      <div className="dock-loader__ui">
        <button type="button" onClick={() => (time >= LOADER_DURATION ? replay() : setPlaying((p) => !p))}>
          {time >= LOADER_DURATION ? "Replay" : playing ? "Pause" : "Play"}
        </button>
        <input type="range" min={0} max={LOADER_DURATION} step={1} value={time} onChange={(e) => seek(+e.target.value)} aria-label="Timeline" />
        <span>{(time / 1000).toFixed(2)}s</span>
      </div>
    </main>
  );
}

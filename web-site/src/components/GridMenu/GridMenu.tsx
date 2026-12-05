/*
 * Grid Menu
 * Referans: chande-menu.js (header'daki 4 nokta butonu). Siyah zemin, 12 × 6 ince çizgili ızgara.
 * • Açılış: perde yukarıdan aşağı açılır (clip-path), ızgara hücreleri sol üstten sağ alta çapraz
 *   sırayla çizilir, büyük başlıklar maskeden satır satır yükselir, küçük yazılar "decode" olur.
 * • İmleç izi (pixel trail): geçilen hücre anında aydınlanır, kısa bekler, sonra yavaşça söner;
 *   yakın hücreler mesafeye göre hafif aydınlanır. Hızlı harekette ara noktalar yarım hücre adımla
 *   doldurulur (getCoalescedEvents), iz kopmaz.
 * • Üye hücreleri: renk bantları (Shape Reveal paleti) aşağıdan tren gibi geçer, son vagon portredir.
 *   İmleç gidince animasyon tamamlanır, 1 sn bekler, sonra tersine oynar: görsel izi bırakır.
 * • Büyük linkler: lime zemin soldan süpürür, siyah yazı katmanı aynı ritimde açılır.
 * • Sosyal ikonlar: 2×2 nokta, hover'da noktalar ↗ ok şekline kayar.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { scramble } from "../ScrambleText/scramble";
import "./GridMenu.css";

const COLS = 12;
const ROWS = 6;
const RUN = 1050; // ms: giriş animasyonu tam süresi
const HOLD = 1000; // ms: tersine dönmeden önce bekleme
const LIT = { hold: 140, fade: 2400, radius: 1.25 };

const PEOPLE = ["Mira Sol", "Ilan Reyes", "Tove Lind", "Kai Moreno", "Noor Haddad", "Lio Brandt", "Ada Quinn", "Remy Okafor", "Sana Ito", "Felix Varga", "Juno Park", "Theo Lark", "Iris Vale", "Omar Siddiq"];
const SOCIAL = ["Dribbble", "Behance", "Instagram", "LinkedIn", null, "Vimeo"] as const;

// üye slotları: 1–3. satır tüm sütunlar, 4–5. satır 6–12. sütunlar
const SLOTS: [number, number][] = [];
for (let r = 1; r <= 3; r++) for (let c = 1; c <= COLS; c++) SLOTS.push([r, c]);
for (let r = 4; r <= 5; r++) for (let c = 6; c <= COLS; c++) SLOTS.push([r, c]);
const EMPTY: [number, number][] = [...SLOTS.slice(PEOPLE.length), [6, 7], [6, 8], [6, 9]];

// büyük linklerin altında ve Contact hücresinde iz parlaması yok (kendi hover'ları var)
const NO_GLOW = new Set<number>();
for (let r = 3; r <= 4; r++) for (let c = 0; c <= 4; c++) NO_GLOW.add(r * COLS + c);
for (let c = 9; c <= 11; c++) NO_GLOW.add(5 * COLS + c);

const at = (r: number, c: number, rs = 1, cs = 1): CSSProperties => ({ gridRow: `${r} / span ${rs}`, gridColumn: `${c} / span ${cs}` });
const v = (o: Record<string, string | number>) => o as CSSProperties;

// ok: [x, y, dx, dy] — normalde 2×2 noktaya toplanır, hover'da ↗
const ARROW = [[3, 3, 0, 0], [10, 3, -7, 0], [17, 3, 0, 0], [17, 10, 0, -7], [17, 17, 0, 0], [10, 10, -7, 7], [3, 17, 0, 0]];
function Dots() {
  return (
    <svg className="grid-menu__arr" viewBox="0 0 20 20" aria-hidden="true">
      {ARROW.map(([x, y, dx, dy], i) => (
        <circle key={i} cx={x} cy={y} r="2.1" fill="currentColor" style={v({ "--dx": `${dx}px`, "--dy": `${dy}px`, "--i": i })} />
      ))}
    </svg>
  );
}

const Lines = ({ t }: { t: string[] }) =>
  t.map((x, i) => (
    <span key={i} className="grid-menu__ln" style={v({ "--l": i })}>
      <i>{x}</i>
    </span>
  ));

// büyük link: lime süpürme + aynı içerikten siyah "mürekkep" katmanı
function Big({ lines, style, className = "grid-menu__big", num }: { lines: string[]; style: CSSProperties; className?: string; num?: string }) {
  const inner = (
    <>
      {num && <span className="grid-menu__num">{num}</span>}
      <span className={num ? "grid-menu__huge" : "grid-menu__bt"}>
        <Lines t={lines} />
      </span>
      <Dots />
    </>
  );
  return (
    <a className={className} style={style} href="#" onClick={(e) => e.preventDefault()}>
      {inner}
      <span className="grid-menu__ink" aria-hidden="true">
        {inner}
      </span>
    </a>
  );
}

export default function GridMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(false);

  // açılınca küçük yazılar konuma göre sırayla decode olur
  useEffect(() => {
    openRef.current = open;
    const root = rootRef.current!;
    if (!open) return;
    const els = root.querySelectorAll<HTMLElement>(".grid-menu__member > span, .grid-menu__num, .grid-menu__social > span");
    const box = root.getBoundingClientRect();
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      scramble(el, 250 + ((r.left - box.left) / box.width) * 260 + ((r.top - box.top) / box.height) * 320);
    });
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  // imleç izi + üye hücreleri
  useEffect(() => {
    const root = rootRef.current!;
    const linesBox = root.querySelector<HTMLElement>(".grid-menu__lines")!;
    const lineCells = [...linesBox.children] as HTMLElement[];
    const memberAt: HTMLElement[] = [];
    root.querySelectorAll<HTMLElement>(".grid-menu__member").forEach((m) => {
      const [r, c] = m.dataset.rc!.split(",").map(Number);
      memberAt[(r - 1) * COLS + (c - 1)] = m;
    });
    const lit: { a: number; t: number }[] = [];
    const fades: number[] = [];
    const t0 = new WeakMap<HTMLElement, number>();
    const offT = new WeakMap<HTMLElement, number>();

    const levelOf = (k: number, now: number) => {
      const L = lit[k];
      if (!L) return 0;
      return now < L.t ? L.a : Math.max(0, L.a * (1 - (now - L.t) / LIT.fade));
    };
    const strike = (k: number, a: number, now: number) => {
      if (NO_GLOW.has(k) || a <= levelOf(k, now) + 0.02) return; // daha parlak hücreyi karartma
      const el = lineCells[k];
      lit[k] = { a, t: now + LIT.hold };
      el.style.setProperty("--lt", "0s");
      el.style.setProperty("--la", a.toFixed(3));
      clearTimeout(fades[k]);
      fades[k] = window.setTimeout(() => {
        el.style.setProperty("--lt", `${LIT.fade}ms`);
        el.style.setProperty("--la", "0");
      }, LIT.hold);
    };
    const memberOn = (m: HTMLElement) => {
      clearTimeout(offT.get(m));
      if (!m.classList.contains("is-on")) t0.set(m, performance.now());
      m.classList.add("is-on");
    };
    const memberOff = (m: HTMLElement) => {
      const left = Math.max(0, RUN - (performance.now() - (t0.get(m) || 0))) + HOLD;
      offT.set(m, window.setTimeout(() => m.classList.remove("is-on"), left));
    };

    let box: DOMRect | null = null;
    let last: [number, number] | null = null;
    let cur = -1;
    const visit = (gx: number, gy: number, now: number) => {
      const c0 = Math.floor(gx);
      const r0 = Math.floor(gy);
      const R = LIT.radius;
      for (let r = Math.max(0, Math.floor(gy - R)); r <= Math.min(ROWS - 1, Math.floor(gy + R)); r++)
        for (let c = Math.max(0, Math.floor(gx - R)); c <= Math.min(COLS - 1, Math.floor(gx + R)); c++) {
          const d = c === c0 && r === r0 ? 0 : Math.hypot(c + 0.5 - gx, r + 0.5 - gy);
          const a = d === 0 ? 1 : Math.max(0, 1 - d / R) * 0.45;
          if (a > 0) strike(r * COLS + c, a, now);
        }
      const k = c0 >= 0 && c0 < COLS && r0 >= 0 && r0 < ROWS ? r0 * COLS + c0 : -1;
      if (k === cur) return;
      if (cur >= 0 && memberAt[cur]) memberOff(memberAt[cur]);
      if (k >= 0 && memberAt[k]) memberOn(memberAt[k]);
      cur = k;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !openRef.current) return;
      box = box || linesBox.getBoundingClientRect();
      const now = performance.now();
      const pts = e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e];
      for (const p of pts) {
        const gx = ((p.clientX - box.left) / box.width) * COLS;
        const gy = ((p.clientY - box.top) / box.height) * ROWS;
        if (last) {
          const steps = Math.ceil(Math.hypot(gx - last[0], gy - last[1]) / 0.5);
          for (let i = 1; i < steps; i++) visit(last[0] + ((gx - last[0]) * i) / steps, last[1] + ((gy - last[1]) * i) / steps, now);
        }
        visit(gx, gy, now);
        last = [gx, gy];
      }
    };
    const onLeave = () => {
      if (cur >= 0 && memberAt[cur]) memberOff(memberAt[cur]);
      cur = -1;
      last = null;
      box = null;
    };
    const reset = () => (box = null);
    const onSocial = (e: PointerEvent) => {
      const a = (e.target as HTMLElement).closest?.(".grid-menu__social");
      if (a && !a.contains(e.relatedTarget as Node)) scramble(a.querySelector("span")!);
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerover", onSocial);
    addEventListener("resize", reset);
    addEventListener("scroll", reset, { passive: true });
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerover", onSocial);
      removeEventListener("resize", reset);
      removeEventListener("scroll", reset);
      fades.forEach(clearTimeout);
    };
  }, []);

  return (
    <main className="grid-menu-demo">
      <header className="grid-menu-demo__bar">
        <span className="grid-menu-demo__logo">studio.</span>
        <button type="button" className={`grid-menu-demo__btn${open ? " is-open" : ""}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <span>{open ? "Close" : "Menu"}</span>
          <i />
          <i />
          <i />
          <i />
        </button>
      </header>
      <section className="grid-menu-demo__page">
        <h1>
          Open the
          <br />
          menu
        </h1>
        <p>Then sweep the cursor across the grid: cells light up and leave a trail, member cells play a color train and reveal a portrait.</p>
      </section>

      <div ref={rootRef} className={`grid-menu${open ? " is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Menu" inert={!open}>
        <div className="grid-menu__grid grid-menu__lines" aria-hidden="true">
          {Array.from({ length: ROWS * COLS }, (_, k) => {
            const r = Math.floor(k / COLS);
            const c = k % COLS;
            return <i key={k} style={{ ...at(r + 1, c + 1), ...v({ "--ld": `${(0.2 + r * 0.06 + c * 0.025).toFixed(3)}s` }) }} />;
          })}
        </div>
        <div className="grid-menu__grid grid-menu__items">
          {PEOPLE.map((name, i) => {
            const [r, c] = SLOTS[i];
            return (
              <div key={name} className="grid-menu__member" style={at(r, c)} data-rc={`${r},${c}`}>
                <div className="grid-menu__fx" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <img alt="" decoding="async" src={`/photos/photo${(i % 6) + 1}.jpg`} />
                </div>
                <span>{name}</span>
              </div>
            );
          })}
          {EMPTY.map(([r, c]) => (
            <div key={`${r},${c}`} className="grid-menu__member grid-menu__member--empty" style={at(r, c)} data-rc={`${r},${c}`}>
              <div className="grid-menu__fx" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
          ))}
          <span className="grid-menu__num" style={at(4, 1)}>
            03
          </span>
          <Big lines={["Become a", "partner"]} style={{ ...at(4, 2, 1, 4), ...v({ "--d": ".35s" }) }} />
          <span className="grid-menu__num" style={at(5, 1)}>
            04
          </span>
          <Big lines={["Join the", "next event"]} style={{ ...at(5, 2, 1, 4), ...v({ "--d": ".47s" }) }} />
          {SOCIAL.map((s, i) =>
            s ? (
              <a key={s} className="grid-menu__social" style={at(6, i + 1)} href="#" onClick={(e) => e.preventDefault()}>
                <Dots />
                <span>{s}</span>
              </a>
            ) : (
              <p key="credit" className="grid-menu__credit" style={at(6, i + 1)}>
                © 2026 Studio
              </p>
            ),
          )}
          <Big className="grid-menu__contact" num="05" lines={["Contact"]} style={{ ...at(6, 10, 1, 3), ...v({ "--d": ".6s" }) }} />
        </div>
      </div>
    </main>
  );
}

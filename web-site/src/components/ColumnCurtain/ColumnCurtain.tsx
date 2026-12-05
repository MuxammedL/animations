/*
 * Column Curtain
 * Referans: chande-transition.js (Barba sayfa geçişi). Üç varyant:
 *  • Sweep — 4 sütun yukarıdan aşağı süpürür, ekranı kaplar, sayfa değişir, aşağıdan çıkıp gider.
 *  • Split — 4 sütun yukarıdan, 4 sütun aşağıdan gelir ve %30 çizgisinde buluşur; sonra iki yana ayrılır.
 *  • Stack — eski sayfa, ortadaki renkli kart ve yeni sayfa birlikte küçülüp yuvarlanır; eski sayfa
 *    ve kart aşağı kayıp çıkar, yeni sayfa büyüyerek yerine oturur.
 * Sütunlar Bayer dither dokulu düz renklerdir; etiketler hedef sayfanın adını taşır.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ditherTile } from "./dither";
import "./ColumnCurtain.css";

gsap.registerPlugin(CustomEase);
const EASE = CustomEase.create("curtain", "0.625, 0.05, 0, 1");

const WIDTHS = [25.625, 24.375, 24.375, 25.625];
const COLORS = ["#dad0a7", "#97a180", "#1c2725", "#144626"];
const COLORS_BOTTOM = ["#144626", "#1c2725", "#97a180", "#dad0a7"];
const STACK_COLOR = "#ef6322";
const VARIANTS = {
  sweep: { duration: 1.12, stagger: 0.06, leaveFrom: "end", revealFrom: "start", enterAt: 1 },
  split: { duration: 1.6, stagger: 0.3, leaveFrom: "center", revealFrom: "edges", enterAt: 2.5, splitAt: 30 },
  stack: {},
} as const;
type Variant = keyof typeof VARIANTS;

const PAGES = [
  { name: "Home", title: "Quiet\nplaces", img: "/photos/photo2.jpg", bg: "#f4f3eb", ink: "#182220" },
  { name: "Gallery", title: "Open\nwater", img: "/photos/photo4.jpg", bg: "#182220", ink: "#f4f3eb" },
  { name: "About", title: "Who\nwe are", img: "/photos/photo6.jpg", bg: "#dad0a7", ink: "#144626" },
];

export default function ColumnCurtain() {
  const [variant, setVariant] = useState<Variant>("sweep");
  const [page, setPage] = useState(0);
  const [target, setTarget] = useState(1);
  const rootRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  // sayfa görünürlüğü: aktif sayfa dışındakiler gizli (geçişte JS açar)
  useEffect(() => {
    rootRef.current!.querySelectorAll<HTMLElement>(".column-curtain__page").forEach((el, i) => {
      gsap.set(el, { autoAlpha: i === page ? 1 : 0, zIndex: i === page ? 1 : 0 });
    });
  }, [page]);

  const go = useCallback(
    (to: number) => {
      if (busy.current || to === page) return;
      busy.current = true;
      setTarget(to);
      const root = rootRef.current!;
      const pages = root.querySelectorAll<HTMLElement>(".column-curtain__page");
      const cur = pages[page];
      const next = pages[to];
      const done = () => {
        busy.current = false;
        setPage(to);
      };

      if (variant === "stack") {
        const middle = root.querySelector<HTMLElement>(".column-curtain__middle")!;
        const flat = "inset(0% 0% 0% 0% round 0rem)";
        const round = "inset(0% 0% 0% 0% round 1rem)";
        gsap.set(cur, { zIndex: 3, clipPath: flat, transformOrigin: "50% 50%" });
        gsap.set(middle, { autoAlpha: 1, zIndex: 2, yPercent: 0, scale: 1, clipPath: flat });
        gsap.set(next, { autoAlpha: 1, zIndex: 1, yPercent: 0, scale: 1, clipPath: flat });
        const ease = "expo.inOut";
        const tExit = 0.9;
        const tNext = tExit + 0.3;
        const tl = gsap.timeline({
          defaults: { ease: EASE },
          onComplete: () => {
            gsap.set([cur, next], { clearProps: "transform,clipPath" });
            gsap.set(middle, { autoAlpha: 0, clearProps: "transform,clipPath" });
            done();
          },
        });
        tl.to([cur, middle, next], { clipPath: round, duration: 0.8 }, 0)
          .to(cur, { scale: 0.95, yPercent: 20, duration: 1.2, ease }, 0)
          .to(middle, { scale: 0.875, yPercent: 10, duration: 1.2, ease }, 0)
          .to(next, { scale: 0.8, duration: 1.2, ease }, 0)
          .to(cur, { yPercent: 130, duration: 1.2 }, tExit)
          .to(middle, { yPercent: 120, duration: 1.2 }, tExit + 0.15)
          .to(next, { scale: 1, duration: 1.2, ease, overwrite: "auto" }, tNext)
          .to([middle, next], { clipPath: flat, duration: 0.8 }, tNext + 1.2 - 0.8);
        return;
      }

      const v = VARIANTS[variant];
      const top = [...root.querySelectorAll<HTMLElement>('[data-set="top"] > i')];
      const bottom = [...root.querySelectorAll<HTMLElement>('[data-set="bottom"] > i')];
      const split = variant === "split";
      const cover = { duration: v.duration, ease: EASE, stagger: { each: v.stagger, from: v.leaveFrom } };
      const reveal = { duration: v.duration, ease: EASE, stagger: { each: v.stagger, from: v.revealFrom }, overwrite: "auto" as const };
      const tl = gsap.timeline({ onComplete: done });
      tl.fromTo(top, { yPercent: 0 }, { yPercent: 100, ...cover }, 0);
      if (split) tl.fromTo(bottom, { yPercent: 0 }, { yPercent: -100, ...cover }, 0);
      // örtü tamken sayfa değişir
      tl.call(() => {
        gsap.set(cur, { autoAlpha: 0 });
        gsap.set(next, { autoAlpha: 1, zIndex: 1 });
      }, undefined, v.enterAt - 0.01);
      if (split) {
        tl.to(top, { yPercent: 0, ...reveal }, v.enterAt).to(bottom, { yPercent: 0, ...reveal }, v.enterAt);
      } else {
        tl.to(top, { yPercent: 200, ...reveal }, v.enterAt);
      }
      // yeni sayfanın başlığı hafifçe yükselir
      tl.fromTo(next.querySelectorAll(".column-curtain__ln > i"), { yPercent: 110 }, { yPercent: 0, duration: 1, ease: "expo.out", stagger: 0.08 }, v.enterAt + 0.3);
    },
    [page, variant],
  );

  const label = PAGES[target].name;
  const order = String(target + 1).padStart(3, "0");
  const splitAt = VARIANTS.split.splitAt;
  const set = (side: "top" | "bottom", colors: string[], labels: string[]) => (
    <div className="column-curtain__set" data-set={side} style={side === "top" ? { top: 0, height: variant === "split" ? `${splitAt}%` : "100%" } : { bottom: 0, height: `${100 - splitAt}%` }}>
      {WIDTHS.map((w, i) => (
        <i key={i} style={{ width: `${w}%`, backgroundColor: colors[i], backgroundImage: ditherTile(colors[i], variant === "split" ? 15 : 12) }}>
          {labels[i] && <span className={`column-curtain__label is-${side === "top" ? (variant === "split" ? "bottom" : "center") : "top"}`}>{labels[i]}</span>}
        </i>
      ))}
    </div>
  );

  return (
    <main className="column-curtain" ref={rootRef}>
      <header className="column-curtain__bar">
        <span className="column-curtain__logo">studio.</span>
        <nav>
          {PAGES.map((p, i) => (
            <button key={p.name} type="button" className={i === page ? "is-current" : ""} onClick={() => go(i)}>
              {p.name}
            </button>
          ))}
        </nav>
      </header>

      {PAGES.map((p) => (
        <section key={p.name} className="column-curtain__page" style={{ background: p.bg, color: p.ink }}>
          <h1>
            {p.title.split("\n").map((l) => (
              <span key={l} className="column-curtain__ln">
                <i>{l}</i>
              </span>
            ))}
          </h1>
          <img src={p.img} alt="" />
        </section>
      ))}

      <div className="column-curtain__wrap" aria-hidden="true">
        {variant !== "stack" && set("top", COLORS, variant === "split" ? ["", "", "0" + (target + 1), ""] : ["", "", "0" + (target + 1), label])}
        {variant === "split" && set("bottom", COLORS_BOTTOM, ["", label, "", ""])}
      </div>
      <div className="column-curtain__middle" aria-hidden="true" style={{ backgroundColor: STACK_COLOR, backgroundImage: ditherTile(STACK_COLOR, 8) }}>
        <span className="column-curtain__label is-top">{label}</span>
        <span className="column-curtain__label is-top is-right">{order}</span>
      </div>

      <div className="column-curtain__ui">
        {(Object.keys(VARIANTS) as Variant[]).map((k) => (
          <button key={k} type="button" className={k === variant ? "is-active" : ""} onClick={() => !busy.current && setVariant(k)}>
            {k}
          </button>
        ))}
      </div>
    </main>
  );
}

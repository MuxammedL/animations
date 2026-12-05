/*
 * Card Loader
 * Referans: giats.me giriş yükleyicisi. (Sayfa geçişi ayrı demo: ../CardTransition)
 * Giriş: sağ altta sayaç %0 → %100 sayar; bitince ad satırı yukarı kayıp kaybolur,
 * ikinci satır alttan gelir. Yükleyici %90'a küçülüp yuvarlak köşeli bir karta dönüşür ve
 * sola kayarak çıkar; aynı anda sayfa sağdan kart olarak girer ve tam ekrana büyür.
 * Arkada Silk Lines.
 */
import { gsap } from "gsap";
import { useCallback, useEffect, useRef, useState } from "react";
import { createSilk } from "../SilkLines/silkScene";
import "./CardLoader.css";

const CONFIG = {
  countDuration: 3.5, // orijinal: 5 sn
  radius: "1.4vw",
  ease: "power2.inOut",
};


// Kart hâli: küçük, yuvarlak köşeli, ince çerçeveli
const CARD = { scale: 0.9, borderRadius: CONFIG.radius, outlineColor: "rgb(240 244 241 / 1)" };
const FULL = { scale: 1, borderRadius: 0, outlineColor: "rgb(240 244 241 / 0)" };

export default function CardLoader() {
  const bgRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const firstRef = useRef<HTMLSpanElement>(null);
  const secondRef = useRef<HTMLSpanElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [busy, setBusy] = useState(true);

  useEffect(() => createSilk(bgRef.current!, { interactive: false }), []);

  // Yükleyici karta dönüşüp sola çıkar, sayfa sağdan kart olarak girip tam ekrana büyür
  const reveal = (tl: gsap.core.Timeline, at: number) => {
    const e = CONFIG.ease;
    tl.to(loaderRef.current, { ...CARD, duration: 0.5, ease: e }, at)
      .to(loaderRef.current, { xPercent: -100, duration: 0.5, ease: e }, at + 0.9)
      .to(pageRef.current, { xPercent: 0, duration: 0.5, ease: e }, at + 0.9)
      .to(pageRef.current, { ...FULL, duration: 0.5, ease: e }, at + 1.4)
      .to(headerRef.current, { autoAlpha: 1, duration: 0.5, ease: e }, at + 1.5)
      .call(() => setBusy(false), [], at + 1.9);
  };

  // Sadece GSAP: state'i değiştirmez (ilk açılışta effect içinden çağrılır)
  const intro = useCallback(() => {
    tlRef.current?.kill();
    const counter = { v: 0 };
    gsap.set(loaderRef.current, { xPercent: 0, ...FULL });
    gsap.set(pageRef.current, { xPercent: 100, ...CARD });
    gsap.set(headerRef.current, { autoAlpha: 0 });
    gsap.set([firstRef.current, countRef.current], { yPercent: 0 });
    gsap.set(secondRef.current, { yPercent: 110 });
    countRef.current!.textContent = "0%";

    const tl = gsap.timeline();
    tlRef.current = tl;
    tl.to(counter, {
      v: 100,
      duration: CONFIG.countDuration,
      ease: CONFIG.ease,
      onUpdate: () => (countRef.current!.textContent = `${Math.round(counter.v)}%`),
    });
    // ad satırı ve sayaç yukarı çıkar, ikinci satır alttan gelir (power4, 1 sn)
    const t = CONFIG.countDuration;
    tl.to([firstRef.current, countRef.current], { yPercent: -110, duration: 1, ease: "power4.inOut" }, t)
      .to(secondRef.current, { yPercent: 0, duration: 1, ease: "power4.inOut" }, t);
    reveal(tl, t + 0.8);
  }, []);

  useEffect(() => {
    intro();
    return () => {
      tlRef.current?.kill();
    };
  }, [intro]);

  const replay = () => {
    setBusy(true);
    intro();
  };

  return (
    <div className="card-loader">
      <div className="card-loader__bg" ref={bgRef} />

      <div className="card-loader__page" ref={pageRef}>
        <img src="/photos/photo1.jpg" alt="" />
        <div className="card-loader__page-text">
          <p>Welcome to</p>
          <h1>Open water</h1>
        </div>
      </div>

      <header className="card-loader__header" ref={headerRef}>
        <b>STUDIO</b>
        <div>
          <button type="button" onClick={replay} disabled={busy}>
            Replay intro
          </button>
        </div>
      </header>

      <div className="card-loader__loader" ref={loaderRef}>
        <div className="card-loader__line">
          <span ref={firstRef}>Art of Code</span>
        </div>
        <div className="card-loader__line">
          <span ref={secondRef}>Hello, welcome</span>
        </div>
        <div className="card-loader__count">
          <span ref={countRef}>0%</span>
        </div>
      </div>
    </div>
  );
}

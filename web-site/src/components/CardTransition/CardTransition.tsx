/*
 * Card Transition
 * Referans: giats.me sayfa geçişi (react-transition-group onExit / onEnter zaman çizelgeleri).
 * Çıkış: başlık söner, sayfa %90'a küçülüp yuvarlak köşeli bir karta dönüşür (0.5 sn),
 *        sonra sola kayar; sağdan aynı kart biçiminde "Loading" yükleyicisi gelir.
 * Giriş: yükleyici biraz bekler, sonra sola çıkar; yeni sayfa sağdan kart olarak girer,
 *        tam ekrana büyür ve başlık geri gelir. Arkada Silk Lines görünür.
 * Bağlantılar başlıktaki menüde; geçiş sürerken yeni tıklamalar yok sayılır.
 */
import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import { createSilk } from "../SilkLines/silkScene";
import "./CardTransition.css";

const CONFIG = {
  ease: "power2.inOut",
  duration: 0.5,
  hold: 1.5, // yükleyicinin ekranda kalma süresi (orijinalde ~1.5 sn)
  radius: "1.4vw",
};

const CARD = { scale: 0.9, borderRadius: CONFIG.radius, outlineColor: "rgb(240 244 241 / 1)" };
const FULL = { scale: 1, borderRadius: 0, outlineColor: "rgb(240 244 241 / 0)" };

const PAGES = ["Home", "About", "Work"] as const;
type Page = (typeof PAGES)[number];

function PageContent({ page }: { page: Page }) {
  if (page === "Home")
    return (
      <div className="card-transition__home">
        <h1>
          Slow places,
          <br />
          <b>quiet pictures</b>
        </h1>
        <img src="/photos/photo1.jpg" alt="" />
      </div>
    );
  if (page === "About")
    return (
      <div className="card-transition__about">
        <h1>About</h1>
        <p>
          A small studio that travels light. We shoot early, edit late and keep only the frames that still feel right a week later. Click another link in the menu: the page folds into a card and slides out, a loading card passes through, and the next page slides in.
        </p>
        <img src="/photos/photo5.jpg" alt="" />
      </div>
    );
  return (
    <div className="card-transition__work">
      <h1>Work</h1>
      <div>
        {[2, 3, 4].map((n) => (
          <figure key={n}>
            <img src={`/photos/photo${n}.jpg`} alt="" />
            <figcaption>Series 0{n - 1}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export default function CardTransition() {
  const bgRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [page, setPage] = useState<Page>("Home");
  const [busy, setBusy] = useState(false);

  useEffect(() => createSilk(bgRef.current!, { interactive: false }), []);

  useEffect(() => {
    gsap.set(loaderRef.current, { xPercent: 100, ...CARD });
    return () => {
      tlRef.current?.kill();
    };
  }, []);

  const go = (next: Page) => {
    if (busy || next === page) return;
    setBusy(true);
    const { ease, duration, hold } = CONFIG;
    const d = { ease, duration };
    const enter = 1 + hold; // girişin başladığı an
    tlRef.current = gsap
      .timeline({ onComplete: () => setBusy(false) })
      // çıkış
      .to(headerRef.current, { autoAlpha: 0, ...d }, 0)
      .to(pageRef.current, { ...CARD, ...d }, 0)
      .set(loaderRef.current, { xPercent: 100, ...CARD }, 0.5)
      .to(pageRef.current, { xPercent: -100, ...d }, 0.5)
      .to(loaderRef.current, { xPercent: 0, ...d }, 0.5)
      .to(loaderRef.current, { ...FULL, ...d }, 1)
      // sayfa ekran dışındayken içerik değişir, sağa alınır
      .call(() => setPage(next), [], 1)
      .set(pageRef.current, { xPercent: 100 }, 1)
      // giriş
      .to(loaderRef.current, { ...CARD, ...d }, enter)
      .to(loaderRef.current, { xPercent: -100, ...d }, enter + 0.5)
      .to(pageRef.current, { xPercent: 0, ...d }, enter + 0.5)
      .to(pageRef.current, { ...FULL, ...d }, enter + 1)
      .to(headerRef.current, { autoAlpha: 1, ...d }, enter + 1.3);
  };

  return (
    <div className="card-transition">
      <div className="card-transition__bg" ref={bgRef} />

      <div className="card-transition__page" ref={pageRef}>
        <PageContent page={page} />
      </div>

      <div className="card-transition__loader" ref={loaderRef}>
        <span>Loading</span>
      </div>

      <header className="card-transition__header" ref={headerRef}>
        <b>STUDIO</b>
        <nav>
          {PAGES.map((p) => (
            <button key={p} type="button" className={p === page ? "is-active" : ""} onClick={() => go(p)} disabled={busy}>
              {p}
            </button>
          ))}
        </nav>
      </header>
    </div>
  );
}

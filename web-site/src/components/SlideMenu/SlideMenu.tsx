/*
 * Slide Menu
 * Referans: giats.me menüsü. "Menu"ye basınca sayfa bir karta dönüşür: %90'a küçülür,
 * köşeleri yuvarlanır, ince bir çerçeve alır, sola kayar ve saydamlaşır. Sağda açılan
 * alanda menü bağlantıları soldan tek tek (stagger) kayarak gelir. Arkada Silk Lines
 * arka planı görünür. Tek GSAP timeline (expo.inOut, 0.92s): aç = play, kapat = reverse.
 * Bağlantılarda üzerine gelince kısa bir alt çizgi, aktif bağlantıda tam alt çizgi.
 */
import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import { createSilk } from "../SilkLines/silkScene";
import PerspectiveText from "./PerspectiveText";
import "./SlideMenu.css";

const GROUPS = [
  { title: "Sitemap", links: ["Home", "About", "Work", "Contact"] },
  { title: "Selected Work", links: ["Northwind", "Halcyon", "Meridian"] },
  { title: "Follow", links: ["Github", "LinkedIn", "Instagram", "Dribbble"] },
];

export default function SlideMenu() {
  const stageRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => createSilk(bgRef.current!, { interactive: false }), []);

  useEffect(() => {
    const mobile = window.innerWidth < 812;
    const ctx = gsap.context(() => {
      const items = menuRef.current!.querySelectorAll(".slide-menu__item, .slide-menu__group-title");
      gsap.set(menuRef.current, { autoAlpha: 0, pointerEvents: "none" });
      gsap.set(items, { xPercent: -100 });
      tlRef.current = gsap
        .timeline({ paused: true, defaults: { duration: 0.92, ease: "expo.inOut" } })
        .to(menuRef.current, { autoAlpha: 1, pointerEvents: "auto" }, 0)
        .to(items, { xPercent: 0, stagger: 0.016 }, 0)
        .to(pageRef.current, { borderRadius: "1.4vw", outlineColor: "rgb(240 244 241 / 1)", scale: 0.9, xPercent: mobile ? -100 : -40, opacity: mobile ? 0.05 : 0.3, pointerEvents: "none" }, 0)
        .to(headerRef.current, { autoAlpha: 0, xPercent: mobile ? -100 : -40, scale: 0.9 }, 0);
    }, stageRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (open) tlRef.current?.play();
    else tlRef.current?.reverse();
  }, [open]);

  return (
    <div className="slide-menu" ref={stageRef}>
      <div className="slide-menu__bg" ref={bgRef} />

      <div className="slide-menu__page" ref={pageRef}>
        <div className="slide-menu__hero">
          <h1>
            Quiet studio
            <br />
            <b>for loud ideas</b>
          </h1>
          <p>Open the menu: the page turns into a card and slides away while the links fly in.</p>
        </div>
        <img src="/photos/photo2.jpg" alt="" />
      </div>

      <header className="slide-menu__header" ref={headerRef}>
        <b>STUDIO</b>
        <button type="button" className="slide-menu__button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="slide-menu-nav">
          <PerspectiveText label="Menu" />
        </button>
      </header>

      <nav id="slide-menu-nav" className="slide-menu__nav" ref={menuRef} aria-hidden={!open}>
        <div className="slide-menu__wrapper">
          {GROUPS.map((g) => (
            <div key={g.title} className="slide-menu__group">
              <p className="slide-menu__group-title">{g.title}</p>
              {g.links.map((l, i) => (
                <a key={l} href="#" onClick={(e) => e.preventDefault()} className={`slide-menu__item ${g.title === "Sitemap" && i === 0 ? "is-active" : ""}`}>
                  <span>{l}</span>
                </a>
              ))}
            </div>
          ))}
        </div>
        <button type="button" className="slide-menu__close" onClick={() => setOpen(false)} aria-label="Close menu">
          ✕
        </button>
      </nav>
    </div>
  );
}

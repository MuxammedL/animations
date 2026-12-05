/*
 * Footer Reveal
 * Referans: giats.me footer'ı ve özel scrollbar'ı.
 * - Footer son bölümün arkasından açılır: yPercent -50 → 0 (scrub). Son bölüm yukarı
 *   kayarken footer daha yavaş gelir, altından çıkıyormuş gibi görünür. Arkada Silk Lines.
 * - Bağlantılar: ok -90° → -150° döner ve sağa kayar, yazı da biraz sağa kayar.
 * - E-posta: altında dalgalı bir çizgi; üzerine gelince çizgi kayar, dalga altından geçer.
 * - Yukarı çık butonu: imlecin girdiği noktadan büyüyen dolgu dairesi.
 * - Scrollbar: sağda ince, mix-blend-mode: difference; sadece scroll sırasında görünür,
 *   1.5 sn sonra söner. Konumu scroll ilerlemesinden (lenis).
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { lenis } from "../../lenis";
import { createSilk } from "../SilkLines/silkScene";
import "./FooterReveal.css";

gsap.registerPlugin(ScrollTrigger);

const SITEMAP = ["Home", "About", "Work"];
const SOCIAL = ["Github", "LinkedIn", "Instagram", "Dribbble"];

function ArrowLink({ children }: { children: string }) {
  return (
    <a href="#" onClick={(e) => e.preventDefault()} className="footer-reveal__link">
      <svg viewBox="0 0 26 27" aria-hidden="true">
        <path d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z" />
      </svg>
      <span>{children}</span>
    </a>
  );
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return <>{now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</>;
}

export default function FooterReveal() {
  const lastRef = useRef<HTMLElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const silkRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLSpanElement>(null);

  useEffect(() => createSilk(silkRef.current!, { interactive: false }), []);

  // Footer: son bölüm biterken -50%'den 0'a gelir
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        footerRef.current,
        { yPercent: -50 },
        {
          yPercent: 0,
          ease: "none",
          scrollTrigger: { trigger: lastRef.current, start: "bottom bottom", end: "+=100%", scrub: true, invalidateOnRefresh: true },
        },
      );
    });
    return () => ctx.revert();
  }, []);

  // Scrollbar: scroll sırasında görünür, konum = ilerleme (en fazla %74 svh)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onScroll = ({ scroll, limit }: { scroll: number; limit: number }) => {
      const top = Math.min(74, (scroll / limit) * 74);
      gsap.to(barRef.current, { opacity: 1, duration: 0.3 });
      gsap.to(thumbRef.current, { top: `${top}svh`, duration: 0.3 });
      clearTimeout(timer);
      timer = setTimeout(() => gsap.to(barRef.current, { opacity: 0, duration: 0.5 }), 1500);
    };
    const off = lenis.on("scroll", onScroll);
    return () => {
      off();
      clearTimeout(timer);
    };
  }, []);

  // dolgu dairesi imlecin girdiği / çıktığı noktadan büyür / küçülür
  const placeBall = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    ballRef.current!.style.left = `${e.clientX - r.left}px`;
    ballRef.current!.style.top = `${e.clientY - r.top}px`;
  };

  return (
    <div className="footer-reveal">
      <section className="footer-reveal__section">
        <p className="footer-reveal__eyebrow">Scroll to the end</p>
        <h1>
          The footer waits
          <br />
          <b>under the page</b>
        </h1>
      </section>
      <section className="footer-reveal__section footer-reveal__section--image">
        <img src="/photos/photo6.jpg" alt="" />
      </section>
      <section className="footer-reveal__section footer-reveal__section--last" ref={lastRef}>
        <h2>Let's make something together.</h2>
      </section>

      <footer className="footer-reveal__footer">
        <div className="footer-reveal__silk" ref={silkRef} />
        <div className="footer-reveal__inner" ref={footerRef}>
          <div className="footer-reveal__col">
            <h6>Sitemap</h6>
            {SITEMAP.map((l) => (
              <ArrowLink key={l}>{l}</ArrowLink>
            ))}
          </div>
          <div className="footer-reveal__col">
            <h6>Follow</h6>
            {SOCIAL.map((l) => (
              <ArrowLink key={l}>{l}</ArrowLink>
            ))}
          </div>
          <div className="footer-reveal__email">
            <h4>Work with us:</h4>
            <a href="#" onClick={(e) => e.preventDefault()}>
              hello@studio.dev
              <svg width="300%" height="100%" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0,56.5c0,0,298.666,0,399.333,0C448.336,56.5,513.994,46,597,46c77.327,0,135,10.5,200.999,10.5c95.996,0,402.001,0,402.001,0" />
              </svg>
            </a>
          </div>

          <div className="footer-reveal__meta">
            <p>
              Local time
              <span>
                <Clock />
              </span>
            </p>
            <p>
              Availability
              <span>Open for a few projects</span>
            </p>
            <p>
              © 2026 Studio
              <span>All rights reserved</span>
            </p>
          </div>

          <div className="footer-reveal__word">STUDIO</div>
          <button
            type="button"
            className="footer-reveal__top"
            aria-label="Back to top"
            onMouseEnter={placeBall}
            onMouseLeave={placeBall}
            onClick={() => lenis.scrollTo(0, { duration: 1.5 })}
          >
            <span className="footer-reveal__ball" ref={ballRef} />
            <svg viewBox="0 0 26 27" aria-hidden="true">
              <path d="M23.2338 12.28L14.7538 20.8V0.239998H11.3538V20.76L2.87375 12.28L0.59375 14.56L13.0738 27L25.5138 14.56L23.2338 12.28Z" />
            </svg>
          </button>
        </div>
      </footer>

      <div className="footer-reveal__scrollbar" ref={barRef} aria-hidden="true">
        <div ref={thumbRef} />
      </div>
    </div>
  );
}

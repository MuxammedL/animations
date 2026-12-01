import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import Lenis from "lenis";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LOGO_PATHS } from "../LandingReveal/logoPaths";

gsap.registerPlugin(ScrollTrigger);

// Logodaki harflerin x konumu (logoPaths.ts üretimiyle aynı): A, O (Of), C (Code)
const STEPS = [
  { path: 0, x: 0, title: "Strategy", text: "We start by understanding the brand, the audience and the problem worth solving." },
  { path: 3, x: 3010, title: "Design", text: "Identity, interface and motion come together into one consistent visual language." },
  { path: 5, x: 5130, title: "Code", text: "Everything is built with care, so it runs fast and feels alive on every screen." },
];

function Letter({ d, x, offRef, onRef }: {
  d: string;
  x: number;
  offRef?: React.Ref<SVGPathElement>;
  onRef: React.Ref<SVGPathElement>;
}) {
  return (
    <svg viewBox={`${x} 0 850 699`} className="h-auto w-full" fill="none">
      <path ref={offRef} d={d} fill="rgba(255,255,255,0.14)" />
      <path ref={onRef} d={d} fill="#ff6e06" />
    </svg>
  );
}

// Scroll boyunca sabitlenen bölüm: harfler sırayla dolar, yanındaki metin değişir.
export default function ScrollLetters() {
  const root = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const fills = useRef<(SVGPathElement | null)[]>([]);
  const texts = useRef<(HTMLDivElement | null)[]>([]);

  useLayoutEffect(() => {
    // Lenis smooth scroll, ScrollTrigger ile senkron
    const lenis = new Lenis();
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      gsap.set(fills.current.slice(1), { opacity: 0 });
      gsap.set(texts.current, { autoAlpha: 0, yPercent: 80 });

      // Metin değişimi: eski metin önce çıkar, sonra yenisi girer (üst üste binmez).
      let active = -1;
      const show = (i: number) => {
        if (i === active) return;
        const prev = active;
        active = i;
        texts.current.forEach((el, k) => {
          if (k === i || k === prev) return;
          gsap.killTweensOf(el);
          gsap.set(el, { autoAlpha: 0 });
        });
        const next = texts.current[i];
        gsap.killTweensOf(next);
        if (prev >= 0) {
          const old = texts.current[prev];
          gsap.killTweensOf(old);
          gsap.to(old, { autoAlpha: 0, yPercent: i > prev ? -60 : 60, duration: 0.25, ease: "power2.in" });
        }
        gsap.fromTo(
          next,
          { autoAlpha: 0, yPercent: prev < 0 || i > prev ? 80 : -80 },
          { autoAlpha: 1, yPercent: 0, duration: 0.7, delay: prev < 0 ? 0 : 0.2, ease: "power4.out" },
        );
      };
      show(0);

      // Zaman çizelgesi: her harf kendi aralığında tam dolu, geçişler kısa ve net.
      // 0-1: A dolu | 1-1.5: A -> O | 1.5-2.5: O dolu | 2.5-3: O -> C | 3-4: C dolu
      gsap
        .timeline({
          scrollTrigger: {
            trigger: pin.current,
            pin: true,
            start: "top top",
            end: "+=" + window.innerHeight * 3,
            scrub: 0.5,
            onUpdate: (self) => show(self.progress < 0.3125 ? 0 : self.progress < 0.6875 ? 1 : 2),
          },
        })
        .to(fills.current[0], { opacity: 0, duration: 0.5 }, 1)
        .to(fills.current[1], { opacity: 1, duration: 0.5 }, 1)
        .to(fills.current[1], { opacity: 0, duration: 0.5 }, 2.5)
        .to(fills.current[2], { opacity: 1, duration: 0.5 }, 2.5)
        .to({}, { duration: 0.5 }, 3.5);
    }, root);
    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    };
  }, []);

  return (
    <div ref={root} className="bg-[#0b0b0f] text-white" style={{ fontFamily: "Inter, sans-serif" }}>
      <div ref={pin} className="grid h-screen items-center px-6">
        <div className="mx-auto grid w-full max-w-5xl items-center gap-10 md:grid-cols-2">
          <div className="mx-auto flex w-full max-w-37.5 flex-col gap-5">
            {STEPS.map((s, i) => (
              <Letter
                key={s.path}
                d={LOGO_PATHS[s.path]}
                x={s.x}
                onRef={(el) => { fills.current[i] = el; }}
              />
            ))}
          </div>
          <div className="relative h-56">
            {STEPS.map((s, i) => (
              <div key={s.title} ref={(el) => { texts.current[i] = el; }} className="absolute inset-0">
                <h2 className="text-4xl font-semibold sm:text-5xl">{s.title}</h2>
                <p className="mt-4 max-w-md text-lg text-neutral-400">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

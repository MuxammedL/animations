import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./ElasticLine.css";

gsap.registerPlugin(ScrollTrigger);

type Handlers = { enter: () => void; move: (e: MouseEvent) => void; leave: () => void };

// Fareyle üzerinden geçince yay gibi bükülen, bırakınca sönümlenerek düzelen çizgi.
function Line() {
  const path = useRef<SVGPathElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const handlers = useRef<Handlers>({ enter() {}, move() {}, leave() {} });

  useEffect(() => {
    const p = path.current!;
    let progress = 0;
    let x = 0.5;
    let time = Math.PI / 2;
    let raf = 0;

    const setPath = (v: number) => {
      const w = svg.current?.clientWidth ?? 0;
      p.setAttribute("d", `M0 100 Q${w * x} ${100 + v}, ${w} 100`);
    };
    const reset = () => {
      time = Math.PI / 2;
      progress = 0;
      setPath(0);
    };
    const animateOut = () => {
      setPath(progress * Math.sin(time));
      progress += (0 - progress) * 0.03;
      time += 0.1;
      if (Math.abs(progress) > 0.5) raf = requestAnimationFrame(animateOut);
      else reset();
    };

    handlers.current = {
      enter: () => {
        cancelAnimationFrame(raf);
        reset();
      },
      move: (e) => {
        const { left, width } = p.getBoundingClientRect();
        x = (e.clientX - left) / width;
        progress += e.movementY;
        setPath(progress);
      },
      leave: animateOut,
    };

    setPath(0);
    window.addEventListener("resize", reset);
    const tween = gsap.fromTo(
      p,
      { scaleX: 0 },
      {
        scaleX: 1,
        duration: 3,
        ease: "power4.out",
        scrollTrigger: { trigger: p, start: "top 95%", once: true },
      },
    );
    return () => {
      window.removeEventListener("resize", reset);
      cancelAnimationFrame(raf);
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <div className="elastic-line">
      <div
        className="elastic-box"
        onMouseEnter={() => handlers.current.enter()}
        onMouseMove={(e) => handlers.current.move(e.nativeEvent)}
        onMouseLeave={() => handlers.current.leave()}
      />
      <svg ref={svg}>
        <path ref={path} stroke="white" />
      </svg>
    </div>
  );
}

export default function ElasticLine() {
  return (
    <div className="min-h-screen bg-[#0b0b0f] px-6 py-24 text-white" style={{ fontFamily: "Inter, sans-serif" }}>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">Elastic line</h1>
        <p className="mt-4 text-neutral-400">Hover the lines and drag the cursor through them.</p>
        <div className="mt-24 space-y-32">
          {["Identity", "Interface", "Motion", "Code"].map((t) => (
            <div key={t}>
              <p className="mb-6 text-2xl font-semibold">{t}</p>
              <Line />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

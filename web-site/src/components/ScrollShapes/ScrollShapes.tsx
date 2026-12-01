import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type Shape = { w: number; h: number; hue: number; radius: string };

// Boyutlar vw cinsinden: farklı büyüklükte şekiller yan yana dizilir.
const ROW_A: Shape[] = [
  { w: 16, h: 13, hue: 24, radius: "0.75rem" },
  { w: 31, h: 20, hue: 270, radius: "0.75rem" },
  { w: 15, h: 15, hue: 190, radius: "9999px" },
  { w: 31, h: 22, hue: 330, radius: "0.75rem" },
  { w: 24, h: 15, hue: 50, radius: "9999px" },
  { w: 16, h: 18, hue: 150, radius: "0.75rem" },
  { w: 28, h: 16, hue: 10, radius: "0.75rem" },
];
const ROW_B: Shape[] = [
  { w: 24, h: 15, hue: 200, radius: "9999px" },
  { w: 15, h: 15, hue: 300, radius: "0.75rem" },
  { w: 31, h: 20, hue: 90, radius: "0.75rem" },
  { w: 16, h: 13, hue: 20, radius: "9999px" },
  { w: 31, h: 22, hue: 250, radius: "0.75rem" },
  { w: 15, h: 18, hue: 170, radius: "0.75rem" },
  { w: 26, h: 15, hue: 340, radius: "9999px" },
];

function Row({ shapes, rowRef }: { shapes: Shape[]; rowRef: React.Ref<HTMLUListElement> }) {
  return (
    <ul ref={rowRef} className="flex w-max items-center gap-6 pl-6 md:pl-[8.5vw]">
      {shapes.map((s, i) => (
        <li
          key={i}
          className="shrink-0"
          style={{
            width: `${s.w}vw`,
            height: `${s.h}vw`,
            borderRadius: s.radius,
            background: `linear-gradient(135deg, hsl(${s.hue} 80% 55%), hsl(${(s.hue + 50) % 360} 70% 22%))`,
          }}
        />
      ))}
    </ul>
  );
}

// Sayfa dikey kaydıkça şekil sıraları yatayda kayar: üst sıra sola, alt sıra sağa.
export default function ScrollShapes() {
  const section = useRef<HTMLDivElement>(null);
  const rowA = useRef<HTMLUListElement>(null);
  const rowB = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const distance = (el: HTMLElement) => () => Math.max(0, el.scrollWidth - window.innerWidth + 100);
      const a = rowA.current!;
      const b = rowB.current!;
      const trigger = { trigger: section.current, scrub: 1, start: "top 100%", end: "bottom 0%", invalidateOnRefresh: true };

      gsap.fromTo(a, { x: 0 }, { x: () => -distance(a)(), ease: "none", scrollTrigger: trigger });
      gsap.fromTo(b, { x: () => -distance(b)() }, { x: 0, ease: "none", scrollTrigger: trigger });
    }, section);
    return () => ctx.revert();
  }, []);

  return (
    <div className="bg-[#0b0b0f] text-white" style={{ fontFamily: "Inter, sans-serif" }}>
      <section className="grid h-screen place-items-center px-6 text-center">
        <div>
          <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">Scroll drift</h1>
          <p className="mt-4 text-neutral-400">Scroll down: the shapes slide sideways.</p>
        </div>
      </section>

      <div ref={section} className="flex flex-col gap-6 overflow-hidden py-16">
        <Row shapes={ROW_A} rowRef={rowA} />
        <Row shapes={ROW_B} rowRef={rowB} />
      </div>

      <section className="grid h-[70vh] place-items-center text-neutral-500">The end</section>
    </div>
  );
}

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

// Metni satırlara böler, her satırı maskenin altından yukarı kaydırır.
function Reveal({ as: Tag = "p", className, children, delay = 0 }: {
  as?: "p" | "h1" | "h2";
  className?: string;
  children: string;
  delay?: number;
}) {
  const ref = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const el = ref.current!;
    let split: SplitText | undefined;
    const ctx = gsap.context(() => {
      split = new SplitText(el, { type: "lines", mask: "lines", linesClass: "line++" });
      gsap.set(split.lines, { yPercent: 100 });
      gsap.to(split.lines, {
        yPercent: 0,
        duration: 1,
        stagger: 0.1,
        delay,
        ease: "power4.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true },
      });
    });
    return () => {
      ctx.revert();
      split?.revert();
    };
  }, [delay]);

  const T = Tag as "p";
  return <T ref={ref} className={className}>{children}</T>;
}

const copy = [
  "We are a small studio crafting identities, interfaces and moving images.",
  "Every line of text slides up from behind an invisible mask, one line after another, as soon as it enters the screen.",
  "Built with GSAP SplitText and ScrollTrigger.",
];

export default function TextReveal() {
  return (
    <div className="min-h-screen bg-[#0b0b0f] text-white" style={{ fontFamily: "Inter, sans-serif" }}>
      <section className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6">
        <Reveal as="h1" className="text-5xl leading-[1.05] font-bold tracking-tight sm:text-7xl">
          Text line reveal on scroll
        </Reveal>
        <Reveal className="mt-6 text-neutral-400" delay={0.3}>Scroll down</Reveal>
      </section>
      {copy.map((t) => (
        <section key={t} className="mx-auto flex min-h-[80vh] max-w-4xl items-center px-6">
          <Reveal as="h2" className="text-3xl leading-tight font-semibold sm:text-5xl">{t}</Reveal>
        </section>
      ))}
    </div>
  );
}

/*
 * Scatter Words
 * Referans: giats.me alıntı bölümü. Metin kelimelere bölünür; her kelime rastgele
 * bir 3D konumdan başlar: z 500–950 (kameraya yakın), xPercent ±100, yPercent ±10,
 * rotationX ±90, opaklık 0. Bölüm 300svh yüksekliğinde ve metin sticky; scroll
 * ilerledikçe (scrub) kelimeler rastgele sırayla yerine oturup okunur bir paragraf olur.
 * GSAP SplitText + ScrollTrigger.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useLayoutEffect, useRef } from "react";
import "./ScatterWords.css";

gsap.registerPlugin(ScrollTrigger, SplitText);

export default function ScatterWords() {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const split = new SplitText(textRef.current!, { type: "words" });
      gsap.set(split.words, { opacity: 0 });
      gsap.fromTo(
        split.words,
        {
          willChange: "opacity, transform",
          z: () => gsap.utils.random(500, 950),
          opacity: 0,
          xPercent: () => gsap.utils.random(-100, 100),
          yPercent: () => gsap.utils.random(-10, 10),
          rotationX: () => gsap.utils.random(-90, 90),
        },
        {
          ease: "expo",
          opacity: 1,
          rotationX: 0,
          rotationY: 0,
          xPercent: 0,
          yPercent: 0,
          z: 0,
          stagger: { each: 0.006, from: "random" },
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <main className="scatter-words">
      <section className="scatter-words__space">
        <p>Scroll down</p>
      </section>

      <section className="scatter-words__section" ref={sectionRef}>
        <div className="scatter-words__sticky">
          <div className="scatter-words__text" ref={textRef}>
            Good tools make good work. Every word flies in from somewhere in space and lands in its place, so the sentence builds itself as you scroll.
          </div>
        </div>
      </section>

      <section className="scatter-words__space">
        <p>End</p>
      </section>
    </main>
  );
}

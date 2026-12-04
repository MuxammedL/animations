/*
 * Sticky Cards (Stack the Deck)
 * Scroll'da sabitlenen bölüm: kartlar sırayla yandan dönerek gelir ve üst üste yığılır,
 * alttaki kartlar biraz yukarı kayıp küçülür.
 * GSAP ScrollTrigger (pin + scrub). Lenis uygulama genelinde src/lenis.ts'te kurulu.
 */
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./StickyCards.css";

gsap.registerPlugin(ScrollTrigger);

const CARDS = ["Launch", "Iterate", "Refine", "Polish", "Ship It"];

const cardYOffset = -4;
const cardScaleStep = 0.035;
const cardEnterRotation = 50;

function getEnterDirection(i: number) {
  return i % 2 === 1 ? 1 : -1;
}

export default function StickyCards() {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const cards = root.current!.querySelectorAll<HTMLElement>(".spotlight-cards .card");
      const totalCards = cards.length;
      const transitions = totalCards - 1;
      const segmentSize = 1 / transitions;

      const isMobile = window.matchMedia("(max-width: 1000px)").matches;
      const cardEnterX = isMobile ? 250 : 350;

      cards.forEach((card, i) => {
        if (i === 0) {
          gsap.set(card, { xPercent: -50, yPercent: -50, scale: 1, rotation: 0 });
        } else {
          const dir = getEnterDirection(i);
          gsap.set(card, {
            xPercent: -50 + cardEnterX * dir,
            yPercent: -50,
            rotation: cardEnterRotation * dir,
            scale: 1,
          });
        }
      });

      ScrollTrigger.create({
        trigger: ".spotlight",
        start: "top top",
        end: `+=${window.innerHeight * 8}px`,
        pin: true,
        pinSpacing: true,
        scrub: 1,
        onUpdate: (self) => {
          const progress = self.progress;

          const activeTransition = Math.min(Math.floor(progress / segmentSize), transitions - 1);
          const segProgress = (progress - activeTransition * segmentSize) / segmentSize;
          const enteringIndex = activeTransition + 1;

          cards.forEach((card, i) => {
            if (i > enteringIndex) {
              const dir = getEnterDirection(i);
              gsap.set(card, {
                xPercent: -50 + cardEnterX * dir,
                yPercent: -50,
                rotation: cardEnterRotation * dir,
                scale: 1,
              });
            } else if (i === enteringIndex) {
              const dir = getEnterDirection(i);
              const enterProgress = gsap.parseEase("power2.out")(segProgress);
              gsap.set(card, {
                xPercent: gsap.utils.interpolate(-50 + cardEnterX * dir, -50, enterProgress),
                yPercent: -50,
                rotation: gsap.utils.interpolate(cardEnterRotation * dir, 0, enterProgress),
                scale: 1,
              });
            } else {
              const baseBehind = activeTransition - i;
              const delayedSeg = gsap.utils.clamp(0, 1, (segProgress - 0.3) / 0.7);
              const easedSeg = gsap.parseEase("power2.out")(delayedSeg);

              const currentBehind = baseBehind + easedSeg;
              const currentYOffset = currentBehind * cardYOffset;
              const currentScale = 1 - currentBehind * cardScaleStep;

              gsap.set(card, {
                xPercent: -50,
                yPercent: -50 + currentYOffset,
                rotation: 0,
                scale: currentScale,
              });
            }
          });
        },
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <div className="sticky-cards" ref={root}>
      <section className="intro">
        <h1>Stack the Deck</h1>
      </section>

      <section className="spotlight">
        <div className="spotlight-cards">
          {CARDS.map((title, i) => (
            <div className="card" id={`card-${i + 1}`} key={title}>
              <h3>{title}</h3>
            </div>
          ))}
        </div>
      </section>

      <section className="outro">
        <h1>Now Scroll Back Up</h1>
      </section>
    </div>
  );
}

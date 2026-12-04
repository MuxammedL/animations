/*
 * Sticky Cards (Stack the Deck)
 * Scroll'da sabitlenen bölüm: kartlar sırayla yandan dönerek gelir ve üst üste yığılır,
 * alttaki kartlar biraz yukarı kayıp küçülür.
 * Toggle açıkken: ilk kart ("Launch") tam ekrandan küçülerek başlar,
 * son kart ("Ship It") sonunda tam ekran olur.
 * GSAP ScrollTrigger (pin + scrub). Lenis uygulama genelinde src/lenis.ts'te kurulu.
 */
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./StickyCards.css";

gsap.registerPlugin(ScrollTrigger);

const CARDS = ["Launch", "Iterate", "Refine", "Polish", "Ship It"];

const cardYOffset = -4;
const cardScaleStep = 0.035;
const cardEnterRotation = 50;

// Pin uzunluğu (ekran sayısı): küçülme + yığma + büyüme
const SHRINK_SCREENS = 2;
const STACK_SCREENS = 8;
const EXPAND_SCREENS = 2;

function getEnterDirection(i: number) {
  return i % 2 === 1 ? 1 : -1;
}

export default function StickyCards() {
  const root = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(true);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const cards = root.current!.querySelectorAll<HTMLElement>(".spotlight-cards .card");
      const totalCards = cards.length;
      const transitions = totalCards - 1;
      const segmentSize = 1 / transitions;

      const isMobile = window.matchMedia("(max-width: 1000px)").matches;
      const cardEnterX = isMobile ? 250 : 350;

      const spotlight = root.current!.querySelector<HTMLElement>(".spotlight")!;
      const spotlightCards = root.current!.querySelector<HTMLElement>(".spotlight-cards")!;
      const firstCard = cards[0];
      const lastCard = cards[totalCards - 1];

      const shrinkScreens = fullscreen ? SHRINK_SCREENS : 0;
      const expandScreens = fullscreen ? EXPAND_SCREENS : 0;
      const totalScreens = shrinkScreens + STACK_SCREENS + expandScreens;
      const shrinkEnd = shrinkScreens / totalScreens;
      const stackEnd = (shrinkScreens + STACK_SCREENS) / totalScreens;

      // fullness: 0 = CSS'teki kart boyutu, 1 = tam ekran
      const setCardFullness = (card: HTMLElement, fullness: number) => {
        if (fullness <= 0) {
          gsap.set(card, { clearProps: "width,height,borderRadius" });
          return;
        }

        const eased = gsap.parseEase("power2.inOut")(fullness);

        // Kartın CSS'teki boyutu (%70 en, 16/8 oran; mobilde %90 x %50)
        const fromW = spotlightCards.clientWidth * (isMobile ? 0.9 : 0.7);
        const fromH = isMobile ? spotlightCards.clientHeight * 0.5 : fromW / 2;

        gsap.set(card, {
          width: gsap.utils.interpolate(fromW, spotlight.clientWidth, eased),
          height: gsap.utils.interpolate(fromH, spotlight.clientHeight, eased),
          borderRadius: gsap.utils.interpolate(16, 0, eased),
        });
      };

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

      if (fullscreen) setCardFullness(firstCard, 1);

      ScrollTrigger.create({
        trigger: ".spotlight",
        start: "top top",
        end: `+=${window.innerHeight * totalScreens}px`,
        pin: true,
        pinSpacing: true,
        scrub: 1,
        onUpdate: (self) => {
          const p = self.progress;
          const progress = gsap.utils.clamp(0, 1, (p - shrinkEnd) / (stackEnd - shrinkEnd));

          if (fullscreen) {
            setCardFullness(firstCard, 1 - gsap.utils.clamp(0, 1, p / shrinkEnd));
            setCardFullness(lastCard, gsap.utils.clamp(0, 1, (p - stackEnd) / (1 - stackEnd)));
          }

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
  }, [fullscreen]);

  return (
    <div className="sticky-cards" ref={root}>
      <label className="sc-toggle">
        <input type="checkbox" checked={fullscreen} onChange={(e) => setFullscreen(e.target.checked)} />
        <span className="sc-switch" aria-hidden="true" />
        Fullscreen cards
      </label>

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

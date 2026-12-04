/*
 * Arc Cards
 * Kartlar büyük bir çemberin yayı üzerinde dizilir ve scroll'da yay boyunca döner.
 * Her kart kendinden öncekinin üstünde; ilk kart ortaya gelince tam ekrana büyür.
 * GSAP ScrollTrigger (pin). Lenis uygulama genelinde src/lenis.ts'te kurulu.
 */
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./ArcCards.css";

gsap.registerPlugin(ScrollTrigger);

const IMAGES = ["/photos/photo1.jpg", "/photos/photo2.jpg", "/photos/photo3.jpg", "/photos/photo4.jpg"];
const EXPAND_INSET = 64;

export default function ArcCards() {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const spotlight = root.current!.querySelector<HTMLElement>(".spotlight")!;
    const spotlightCopy = root.current!.querySelector<HTMLElement>(".spotlight-copy")!;
    const totalCards = IMAGES.length;
    // DOM'da ters sırada (4 → 1); dizide 1 → 4
    const cards = [...spotlight.querySelectorAll<HTMLElement>(".card")].reverse();
    const images = cards.map((card) => card.querySelector("img")!);

    // Genişlik: sidebar yüzünden pencere değil, bölümün kendi genişliği
    let viewportWidth = spotlight.clientWidth;
    let viewportHeight = window.innerHeight;
    let cardSize = viewportWidth < 1000 ? 320 : 500;
    let circleRadius = viewportWidth < 1000 ? 800 : 1250;
    let expandedWidth = viewportWidth - EXPAND_INSET;
    let expandedHeight = viewportHeight - EXPAND_INSET;
    let expandOriginX = circleRadius * Math.sin(0.25);
    let expandOriginY = circleRadius * (1 - Math.cos(0.25));
    const expandOriginRotation = (0.25 * 180) / Math.PI;
    let copyHidden = false;

    const recalculate = () => {
      viewportWidth = spotlight.clientWidth;
      viewportHeight = window.innerHeight;
      cardSize = viewportWidth < 1000 ? 320 : 500;
      circleRadius = viewportWidth < 1000 ? 800 : 1250;
      expandedWidth = viewportWidth - EXPAND_INSET;
      expandedHeight = viewportHeight - EXPAND_INSET;
      expandOriginX = circleRadius * Math.sin(0.25);
      expandOriginY = circleRadius * (1 - Math.cos(0.25));
    };

    const onResize = () => {
      recalculate();
      ScrollTrigger.refresh();
    };

    const ctx = gsap.context(() => {
      images.forEach((img) => gsap.set(img, { scale: 1.15 }));

      cards.forEach((card, i) => {
        const angle = 1.5 - i * 0.45;

        gsap.set(card, {
          xPercent: -50,
          yPercent: -50,
          x: circleRadius * Math.sin(angle),
          y: circleRadius * (1 - Math.cos(angle)),
          rotation: (angle * 180) / Math.PI,
          width: cardSize,
          height: cardSize,
          borderRadius: 10,
          zIndex: i + 1, // sonraki kart öncekinin üstünde
        });
      });

      ScrollTrigger.create({
        trigger: spotlight,
        start: "top top",
        end: `+=${viewportHeight * 10}`,
        pin: true,
        onUpdate: (self) => {
          const baseAngle = gsap.utils.interpolate(1.5, -1.5, self.progress);

          if (self.progress > 0.5 && !copyHidden) {
            copyHidden = true;
            gsap.to(spotlightCopy, { opacity: 0, duration: 0.3 });
          } else if (self.progress < 0.5 && copyHidden) {
            copyHidden = false;
            gsap.to(spotlightCopy, { opacity: 1, duration: 0.3 });
          }

          cards.forEach((card, i) => {
            const angle = baseAngle - i * 0.45;

            if (i === 0 && angle < 0.25) {
              const expandProgress = gsap.utils.clamp(0, 1, (0.25 - angle) / 1.5);

              gsap.set(card, {
                xPercent: -50,
                yPercent: -50,
                x: gsap.utils.interpolate(expandOriginX, 0, expandProgress),
                y: gsap.utils.interpolate(expandOriginY, 0, expandProgress),
                rotation: gsap.utils.interpolate(expandOriginRotation, 0, expandProgress),
                width: gsap.utils.interpolate(cardSize, expandedWidth, expandProgress),
                height: gsap.utils.interpolate(cardSize, expandedHeight, expandProgress),
                borderRadius: gsap.utils.interpolate(10, 20, expandProgress),
                zIndex: totalCards + 1, // büyüyen kart hepsinin üstünde
              });

              gsap.set(images[i], { scale: gsap.utils.interpolate(1.15, 1, expandProgress) });
              return;
            }

            gsap.set(card, {
              xPercent: -50,
              yPercent: -50,
              x: circleRadius * Math.sin(angle),
              y: circleRadius * (1 - Math.cos(angle)),
              rotation: (angle * 180) / Math.PI,
              width: cardSize,
              height: cardSize,
              borderRadius: 10,
              zIndex: i + 1,
            });

            gsap.set(images[i], { scale: 1.15 });
          });
        },
      });
    }, root);

    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      ctx.revert();
    };
  }, []);

  return (
    <div className="arc-cards" ref={root}>
      <section className="intro">
        <h1>Scroll to begin</h1>
      </section>

      <section className="spotlight">
        <div className="spotlight-copy">
          <h1>The Art of Michelangelus</h1>
          <p>A curated collection of timeless works, reimagined through modern craft and digital precision.</p>
        </div>

        {[...IMAGES].reverse().map((src) => (
          <div className="card" key={src}>
            <img src={src} alt="" />
          </div>
        ))}
      </section>

      <section className="outro">
        <h1>More to explore</h1>
      </section>
    </div>
  );
}

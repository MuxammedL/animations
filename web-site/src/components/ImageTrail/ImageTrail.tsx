import { useEffect, useRef } from "react";
import gsap from "gsap";
import "./ImageTrail.css";

type Point = { x: number; y: number };

const IMAGES = Array.from({ length: 10 }, (_, i) => `/stickers/s${i + 1}.png`);
// İmleç bu kadar piksel ilerleyince yeni bir sticker çıkar
const THRESHOLD = 100;

export default function ImageTrail() {
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let lastPos: Point | null = null;

    // gsap.context: bileşen kaldırılınca tüm tween'ler revert() ile temizlenir
    const ctx = gsap.context(() => {}, container);

    const spawnImage = (from: Point, to: Point) => {
      const img = document.createElement("img");
      img.src = IMAGES[Math.floor(Math.random() * IMAGES.length)];
      img.className = "trail-image";
      img.alt = "";
      container.appendChild(img);

      // ctx.add: event içinde oluşan tween de context'e kaydolur
      ctx.add(() =>
        gsap
          .timeline({ onComplete: () => img.remove() })
          .fromTo(
            img,
            {
              x: from.x,
              y: from.y,
              xPercent: -50,
              yPercent: -50,
              rotation: gsap.utils.random(-25, 25),
              scale: 0,
            },
            {
              // Hareket yönünde biraz ileri fırlar
              x: to.x + (to.x - from.x) * 0.75,
              y: to.y + (to.y - from.y) * 0.75,
              scale: 1,
              duration: 1,
              ease: "expo.out",
            },
          )
          .to(
            img,
            { scale: 0, duration: 0.65, ease: "power2.inOut" },
            "+=0.15",
          ),
      );
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const pos = { x: e.clientX - rect.left, y: e.clientY - rect.top };

      if (!lastPos) {
        lastPos = pos;
        return;
      }
      if (Math.hypot(pos.x - lastPos.x, pos.y - lastPos.y) < THRESHOLD) return;

      spawnImage(lastPos, pos);
      lastPos = pos;
    };

    // Bölümden çıkıp geri girince eski konumdan sıçrama olmasın
    const handleMouseLeave = () => {
      lastPos = null;
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseleave", handleMouseLeave);
      ctx.revert();
      container.querySelectorAll(".trail-image").forEach((img) => img.remove());
    };
  }, []);

  return (
    <section ref={containerRef} className="image-trail">
      <h1>Things get loud around here</h1>
    </section>
  );
}

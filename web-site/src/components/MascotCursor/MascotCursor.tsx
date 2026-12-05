/*
 * Mascot Cursor
 * Referans: chande-cursor.js. İmlecin arkasından bir karakter gelir: gecikmeli (lerp)
 * takip eder, hızına göre yana eğilir, bağlantı / butonun üstünde biraz büyür.
 * Gerçek imleç tarayıcının imleci kalır (tıklama gecikmesiz) ama şekli Figma tarzı
 * yuvarlak köşeli bir ok olur (CSS cursor: url(svg)). Her karede tek bir transform
 * yazılır; karakter yeterince yaklaşınca rAF kendiliğinden durur.
 * Sadece gerçek farede (pointer: fine) çalışır.
 */
import { useEffect, useRef } from "react";
import "./MascotCursor.css";

const CONFIG = {
  size: 120, // px
  lerp: 0.16, // 0..1, küçüldükçe daha gecikmeli
  offsetX: 18, // imlecin ucunu kapatmasın
  offsetY: 18,
  tilt: 0.6, // hıza göre eğilme
  hoverScale: 1.25,
  src: "/stickers/s3.png",
  arrowColor: "#000000",
  arrowStroke: "#ffffff",
  arrowSize: 24,
};

// Figma oku: sivri ucu viewBox'ta (3, 3), tıklama noktası da orası
const ARROW =
  "M3.6 2.9C3.2 2.7 2.7 3.2 2.9 3.6L9.3 20.3C9.5 20.9 10.4 20.9 10.6 20.3L12.9 13.5" +
  "C13 13.2 13.2 13 13.5 12.9L20.3 10.6C20.9 10.4 20.9 9.5 20.3 9.3Z";

function arrowCursor() {
  const n = CONFIG.arrowSize;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 24 24">` +
    `<path d="${ARROW}" transform="translate(.6 .9)" fill="rgba(0,0,0,.25)"/>` +
    `<path d="${ARROW}" fill="${CONFIG.arrowColor}" stroke="${CONFIG.arrowStroke}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  const hot = Math.round((3 * n) / 24);
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${hot} ${hot}, auto`;
}

export default function MascotCursor() {
  const rootRef = useRef<HTMLElement>(null);
  const mascotRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = rootRef.current!;
    const el = mascotRef.current!;
    root.style.setProperty("--arrow-cursor", arrowCursor());
    if (!matchMedia("(pointer: fine)").matches) return;

    const pos = { x: innerWidth / 2, y: innerHeight / 2 };
    const target = { ...pos };
    let scale = 1;
    let hovering = false;
    let raf = 0;

    const frame = () => {
      raf = 0;
      const dx = target.x - pos.x;
      const dy = target.y - pos.y;
      pos.x += dx * CONFIG.lerp;
      pos.y += dy * CONFIG.lerp;
      const wantScale = hovering ? CONFIG.hoverScale : 1;
      scale += (wantScale - scale) * 0.2;
      const rot = Math.max(-25, Math.min(25, dx * CONFIG.tilt * 0.2));
      el.style.transform = `translate3d(${pos.x + CONFIG.offsetX}px, ${pos.y + CONFIG.offsetY}px, 0) rotate(${rot}deg) scale(${scale})`;
      if (Math.abs(dx) + Math.abs(dy) > 0.3 || Math.abs(wantScale - scale) > 0.01) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      target.x = e.clientX;
      target.y = e.clientY;
      hovering = !!(e.target as Element).closest?.("a, button, label, input, select");
      el.classList.add("is-on");
      kick();
    };
    const onLeave = () => el.classList.remove("is-on");
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section className="mascot-cursor" ref={rootRef}>
      <div className="mascot-cursor__content">
        <p>Move the mouse</p>
        <h1>
          A friend that
          <br />
          <b>follows the cursor</b>
        </h1>
        <div className="mascot-cursor__links">
          <a href="#" onClick={(e) => e.preventDefault()}>
            Hover a link
          </a>
          <button type="button">Or a button</button>
        </div>
      </div>
      <img className="mascot-cursor__mascot" ref={mascotRef} src={CONFIG.src} alt="" aria-hidden="true" style={{ width: CONFIG.size }} />
    </section>
  );
}

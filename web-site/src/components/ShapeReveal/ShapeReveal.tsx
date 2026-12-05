/*
 * Shape Reveal
 * Referans: chande-reveal.js (+ hero kartlarındaki görsel değişimi).
 * Tıklayınca görsel değişir: köşeden çapraz uçan renkli şekil katmanları kartı
 * örter ve trenin son vagonu olarak yeni görsel açılır. Oynatıcı: ./revealPlayer.ts
 */
import { useEffect, useRef, useState } from "react";
import "./ShapeReveal.css";
import { coverCanvas, playReveal } from "./revealPlayer";

const IMAGES = ["/photos/photo1.jpg", "/photos/photo2.jpg", "/photos/photo3.jpg", "/photos/photo4.jpg", "/photos/photo5.jpg", "/photos/photo6.jpg"];
const NAMES = ["Morning", "Highlands", "Coast", "Forest", "Desert", "Night"];

export default function ShapeReveal() {
  const boxRef = useRef<HTMLDivElement>(null);
  const imgRefs = useRef<HTMLImageElement[]>([]);
  const [index, setIndex] = useState(0);
  const [fromLeft, setFromLeft] = useState(false);
  const [plain, setPlain] = useState(false);
  const busy = useRef(false);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cancelRef.current?.(), []);

  async function next() {
    const box = boxRef.current;
    if (!box || busy.current) return;
    busy.current = true;
    const to = (index + 1) % IMAGES.length;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(box.offsetWidth * dpr);
    const h = Math.round(box.offsetHeight * dpr);
    const [a, b] = await Promise.all([coverCanvas(imgRefs.current[index], w, h), coverCanvas(imgRefs.current[to], w, h)]);
    if (b) {
      const run = playReveal(box, { from: a, to: b, levels: 8, fromLeft, plain });
      cancelRef.current = run.cancel;
      try {
        await run.finished;
      } catch {
        busy.current = false;
        return; // sayfadan çıkıldı
      }
    }
    setIndex(to);
    busy.current = false;
  }

  return (
    <section className="shape-reveal">
      <figure className="shape-reveal__card">
        <div className="shape-reveal__media" ref={boxRef} onClick={next}>
          {IMAGES.map((src, i) => (
            <img
              key={src}
              src={src}
              alt=""
              className={i === index ? "is-on" : ""}
              ref={(el) => {
                if (el) imgRefs.current[i] = el;
              }}
            />
          ))}
        </div>
        <figcaption>
          <span>0{index + 1}</span>
          <span>{NAMES[index]}</span>
        </figcaption>
      </figure>

      <div className="shape-reveal__controls">
        <button onClick={next}>Next image</button>
        <button className={fromLeft ? "is-active" : ""} onClick={() => setFromLeft((v) => !v)}>
          From {fromLeft ? "left" : "right"}
        </button>
        <button className={plain ? "is-active" : ""} onClick={() => setPlain((v) => !v)}>
          {plain ? "Image only" : "Color layers"}
        </button>
      </div>
    </section>
  );
}

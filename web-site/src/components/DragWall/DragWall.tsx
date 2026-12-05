/*
 * Drag Wall
 * Referans: chande-wall.js ("Anılar" kolajı). Tahtaya serbestçe yerleştirilmiş parçalar
 * (sticker, fotoğraf) fare ile sürüklenip bırakılır: tutulan parça biraz büyür ve gölge alır,
 * bırakınca orada kalır. Katman sırası değişmez (alttaki parça üste çıkmaz). Kayıt yok:
 * sayfa yenilenince her şey yerine döner. Dokunmatik ekranda sürükleme kapalı (sayfa kaysın).
 * Konumlar 1920 genişlikli tasarıma göre (container query birimiyle ölçeklenir).
 */
import { useEffect, useRef, type CSSProperties } from "react";
import "./DragWall.css";

type Piece = { img: string; x: number; y: number; w: number; rot: number; photo?: boolean };

// x, y = sol üst köşe, w = genişlik (1920 tasarım pikseli), rot = derece; sıra = katman sırası
const PIECES: Piece[] = [
  { img: "/photos/photo1.jpg", x: 170, y: 140, w: 440, rot: -6, photo: true },
  { img: "/photos/photo4.jpg", x: 1240, y: 110, w: 400, rot: 5, photo: true },
  { img: "/photos/photo2.jpg", x: 700, y: 430, w: 470, rot: 2, photo: true },
  { img: "/photos/photo6.jpg", x: 1350, y: 560, w: 360, rot: -4, photo: true },
  { img: "/stickers/s1.png", x: 560, y: 120, w: 210, rot: 12 },
  { img: "/stickers/s3.png", x: 1080, y: 250, w: 220, rot: -10 },
  { img: "/stickers/s5.png", x: 260, y: 600, w: 240, rot: 8 },
  { img: "/stickers/s7.png", x: 1720, y: 330, w: 170, rot: -14 },
  { img: "/stickers/s2.png", x: 980, y: 790, w: 200, rot: 16 },
  { img: "/stickers/s9.png", x: 60, y: 420, w: 180, rot: -8 },
];

export default function DragWall() {
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const board = boardRef.current!;
    const offsets = new WeakMap<HTMLElement, { x: number; y: number }>();
    const canDrag = () => matchMedia("(hover: hover) and (pointer: fine)").matches;

    const onDown = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.<HTMLElement>(".drag-wall__piece");
      if (!el || !canDrag() || e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const base = offsets.get(el) ?? { x: 0, y: 0 };
      offsets.set(el, base);
      const sx = e.clientX - base.x;
      const sy = e.clientY - base.y;
      el.classList.add("is-drag");
      const move = (ev: PointerEvent) => {
        base.x = ev.clientX - sx;
        base.y = ev.clientY - sy;
        el.style.translate = `${base.x}px ${base.y}px`;
      };
      const up = () => {
        el.classList.remove("is-drag");
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    };
    board.addEventListener("pointerdown", onDown);
    return () => board.removeEventListener("pointerdown", onDown);
  }, []);

  return (
    <section className="drag-wall">
      <header className="drag-wall__title">
        <h2>Memories</h2>
        <p>Drag the pieces around the board</p>
      </header>
      <div className="drag-wall__board" ref={boardRef}>
        {PIECES.map((p, i) => (
          <img
            key={i}
            className={`drag-wall__piece ${p.photo ? "is-photo" : ""}`}
            src={p.img}
            alt=""
            draggable={false}
            style={{ "--x": p.x, "--y": p.y, "--w": p.w, "--r": p.rot } as CSSProperties}
          />
        ))}
      </div>
    </section>
  );
}

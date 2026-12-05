/*
 * Stamp Space
 * Referans: chande-g3.js (Edoardo Lunardi'nin Infinite Canvas'ı üzerine, MIT). Sonsuz 3D boşlukta
 * pul markası gibi dişli kenarlı fotoğraflar; sürükle / tekerlek / WASD ile uç, bir teme tıkla:
 * ekrandaki yerinden ortaya uçar, tekrar tıkla ya da Esc: yerine döner.
 * Çalışma zamanı: ./space.ts
 */
import { useEffect, useRef, type CSSProperties } from "react";
import { mountSpace } from "./space";
import "./StampSpace.css";

const PHOTOS = [1, 2, 3, 4, 5, 6].map((n) => `/photos/photo${n}.jpg`);
const FLOOR = "#f7f3ed";
const OPEN = { ms: 680, ease: "cubic-bezier(0.16, 1, 0.3, 1)" };
const CLOSE = { ms: 520, ease: "cubic-bezier(0.76, 0, 0.24, 1)" };

export default function StampSpace() {
  const stageRef = useRef<HTMLDivElement>(null);
  const lbRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const stage = stageRef.current!;
    const lb = lbRef.current!;
    const frame = frameRef.current!;
    let from: DOMRect | null = null;
    let busy = false;

    // lightbox çerçevesi: ekranın ~%78'ine sığan boy; FLIP = başlangıç dikdörtgeninden transform ile açıl
    const flip = (rect: DOMRect, dir: "in" | "out") => {
      const to = frame.getBoundingClientRect();
      const t = `translate(${rect.left - to.left}px, ${rect.top - to.top}px) scale(${rect.width / to.width}, ${rect.height / to.height})`;
      const cfg = dir === "in" ? OPEN : CLOSE;
      lb.animate([{ backgroundColor: dir === "in" ? "rgb(247 243 237 / 0)" : "rgb(247 243 237 / 0.82)" }, { backgroundColor: dir === "in" ? "rgb(247 243 237 / 0.82)" : "rgb(247 243 237 / 0)" }], { duration: cfg.ms, easing: cfg.ease, fill: "forwards" });
      return frame.animate(dir === "in" ? [{ transform: t }, { transform: "none" }] : [{ transform: "none" }, { transform: t }], { duration: cfg.ms, easing: cfg.ease, fill: "forwards" }).finished;
    };

    const space = mountSpace(stage, PHOTOS, FLOOR, (_src, rect, paper) => {
      from = rect;
      const r = stage.getBoundingClientRect();
      const k = Math.min((r.width * 0.78) / paper.width, (r.height * 0.78) / paper.height);
      frame.width = paper.width;
      frame.height = paper.height;
      frame.getContext("2d")!.drawImage(paper, 0, 0);
      frame.style.width = `${paper.width * k}px`;
      frame.style.height = `${paper.height * k}px`;
      lb.hidden = false;
      busy = true;
      flip(rect, "in").then(() => (busy = false));
    });

    const close = () => {
      if (lb.hidden || busy || !from) return;
      busy = true;
      flip(from, "out").then(() => {
        lb.hidden = true;
        frame.getAnimations().forEach((a) => a.cancel());
        lb.getAnimations().forEach((a) => a.cancel());
        space.release();
        busy = false;
      });
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    lb.addEventListener("click", close);
    addEventListener("keydown", onKey);
    return () => {
      lb.removeEventListener("click", close);
      removeEventListener("keydown", onKey);
      space.destroy();
    };
  }, []);

  return (
    <main className="stamp-space" style={{ "--floor": FLOOR } as CSSProperties}>
      <div className="stamp-space__stage" ref={stageRef} />
      <header className="stamp-space__hud">
        <h1>Stamp Space</h1>
        <p>Drag to pan · scroll to fly · WASD / QE · click a stamp</p>
      </header>
      <div className="stamp-space__lb" ref={lbRef} hidden>
        <canvas className="stamp-space__frame" ref={frameRef} />
      </div>
    </main>
  );
}

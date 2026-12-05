/*
 * Scramble Text
 * Referans: chande-scramble.js. Üzerine gelince harfler rastgele kod işaretlerine
 * dönüşür ve soldan sağa gerçek harflere oturur; aynı anda 1px'lik alt çizgi
 * soldan sağa uzar, imleç çıkınca sağa doğru geri çekilir.
 * Çalışırken öğe ilk genişliğini korur (işaretler harflerden geniş/dar olsa da
 * yanındaki yazıları itmez).
 */
import { useEffect, useRef } from "react";
import "./ScrambleText.css";
import { scramble, scrambleStates as states } from "./scramble";

const LINKS = ["About", "Agenda", "Speakers", "Gallery", "Partners", "Register"];

export default function ScrambleText() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = [...root.querySelectorAll<HTMLElement>("[data-scramble]")];

    const onOver = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-scramble]");
      if (!el || el.contains(e.relatedTarget as Node | null)) return;
      scramble(el);
    };
    root.addEventListener("pointerover", onOver);

    // giriş: başlık ve linkler sırayla bir kez çözülsün
    targets.forEach((el, i) => scramble(el, 200 + i * 90));

    return () => {
      root.removeEventListener("pointerover", onOver);
      targets.forEach((el) => {
        const st = states.get(el);
        if (!st) return;
        cancelAnimationFrame(st.raf);
        st.nodes.forEach((node, i) => (node.nodeValue = st.original[i]));
        el.style.minWidth = st.lockedMinWidth ?? el.style.minWidth;
        states.delete(el);
      });
    };
  }, []);

  return (
    <section className="scramble-text" ref={rootRef}>
      <nav className="scramble-text__nav">
        {LINKS.map((label) => (
          <a key={label} href="#/scramble-text" data-scramble onClick={(e) => e.preventDefault()}>
            {label}
          </a>
        ))}
      </nav>

      <h1 className="scramble-text__title">
        <span data-scramble>Decode</span> <span data-scramble>the</span> <span data-scramble>noise</span>
      </h1>

      <p className="scramble-text__hint">
        <span data-scramble>Hover any word</span>
      </p>
    </section>
  );
}

/*
 * Silk Lines
 * Referans: giats.me arka planı. Perlin gürültüsüyle bükülen sinüs çizgileri,
 * koyu ipek / saten gibi yavaşça akan dalgalar oluşturur. Üç gürültü katmanı
 * (uOffsetX / uOffsetY 0.1 ↔ 5 arasında yavaşça gidip gelir) birbirine
 * karışır; karışım oranını uMouse2D belirler. Orijinalde uMouse2D sabit (1, 1);
 * burada imleçle yumuşakça değişir, böylece dalgalar fareye tepki verir.
 * Düşük çözünürlükte (dpr ≤ 1, antialias yok) çizilir: zaten bulanık bir görüntü.
 */
import { useEffect, useRef } from "react";
import "./SilkLines.css";
import { createSilk } from "./silkScene";

export default function SilkLines() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => createSilk(hostRef.current!), []);

  return (
    <section className="silk-lines">
      <div className="silk-lines__canvas" ref={hostRef} />
      <div className="silk-lines__content">
        <h1>
          Soft light
          <br />
          on dark silk
        </h1>
        <p>Move the cursor to bend the waves</p>
      </div>
    </section>
  );
}

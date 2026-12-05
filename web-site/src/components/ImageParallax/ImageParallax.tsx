/*
 * Image Parallax
 * Referans: chande-parallax.js. Görseller, merkezlerinin ekran merkezine uzaklığına
 * göre sayfadan farklı hızda kayar: kayma = (görsel merkezi − ekran merkezi) × speed.
 * speed > 0 = sayfadan yavaş (derinde), < 0 = hızlı (öne çıkar). Görsele özel
 * katsayı: data-parallax="0.2".
 *
 * İki mod:
 *   inner — ÇERÇEVE sabit, sadece içerideki resim kayar: görsel `zoom` kat büyütülür,
 *           kaydırılır, sonra clip-path ile eski çerçeveye kırpılır (scale / translate
 *           tersine hesaplanır). Bitişik düzenlerde boşluk açılmaz.
 *           En fazla kayma = (zoom − 1) × yükseklik / 2.
 *   move  — görselin tamamı kayar, ±max px ile sınırlı.
 * CSS'in bağımsız `translate` / `scale` özellikleri kullanılır; `transform`'a dokunulmaz.
 */
import { useEffect, useRef, useState } from "react";
import "./ImageParallax.css";

type Mode = "inner" | "move";

const CONFIG = {
  speed: 0.12, // ekran merkezine uzaklığa göre kayma (0 = kapalı)
  zoom: 1.15, // inner: kayacak yer için büyütme
  max: 80, // move: en fazla kayma (px)
  smooth: 0.18, // 0..1 takip (1 = anında)
};

type Item = { el: HTMLElement; k: number; cur: number; on: boolean };

export default function ImageParallax() {
  const rootRef = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<Mode>("inner");
  const modeRef = useRef<Mode>(mode);

  useEffect(() => {
    modeRef.current = mode;
    window.dispatchEvent(new Event("image-parallax:kick"));
  }, [mode]);

  useEffect(() => {
    const root = rootRef.current!;
    const items: Item[] = [...root.querySelectorAll<HTMLElement>("[data-parallax]")].map((el) => ({
      el,
      k: el.dataset.parallax ? +el.dataset.parallax / CONFIG.speed || 1 : 1,
      cur: 0,
      on: false,
    }));

    let raf = 0;
    let last = 0;

    function frame(t: number) {
      raf = 0;
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 1 / 60;
      last = t;
      const ease = 1 - Math.pow(1 - Math.min(Math.max(CONFIG.smooth, 0.01), 1), dt * 60);
      const mid = innerHeight / 2;
      const inner = modeRef.current === "inner";
      let moving = false;

      for (const it of items) {
        if (!it.on) continue;
        const H = it.el.offsetHeight;
        const W = it.el.offsetWidth;
        const z = inner ? Math.max(1, CONFIG.zoom) : 1;
        const lim = inner ? ((z - 1) * H) / 2 : CONFIG.max;
        const r = it.el.getBoundingClientRect();
        // move modunda uygulanan kaymayı çıkar: görselin "asıl" yerini ölç
        const c = r.top + r.height / 2 - (inner ? 0 : it.cur);
        const goal = Math.max(-lim, Math.min(lim, (c - mid) * CONFIG.speed * it.k));

        it.cur += (goal - it.cur) * ease;
        if (Math.abs(goal - it.cur) < 0.05) it.cur = goal;
        else moving = true;

        const d = it.cur;
        it.el.style.translate = `0 ${d.toFixed(2)}px`;
        if (inner) {
          // sayfadaki eski çerçeve [0, H], görselin kendi koordinatına çevrilir
          // (merkez etrafında z ölçek + d kayma): y_öz = H/2 + (y − d − H/2) / z
          const top = H / 2 - (H / 2 + d) / z;
          const bot = H / 2 + (H / 2 - d) / z;
          const side = W / 2 - W / (2 * z);
          it.el.style.scale = String(z);
          it.el.style.clipPath = `inset(${top.toFixed(2)}px ${side.toFixed(2)}px ${(H - bot).toFixed(2)}px ${side.toFixed(2)}px)`;
        } else {
          it.el.style.scale = "";
          it.el.style.clipPath = "";
        }
      }
      if (moving) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const it = items.find((x) => x.el === e.target);
          if (it) it.on = e.isIntersecting;
        });
        kick();
      },
      { rootMargin: "25% 0px" },
    );
    items.forEach((it) => io.observe(it.el));
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    window.addEventListener("image-parallax:kick", kick);

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      window.removeEventListener("image-parallax:kick", kick);
      cancelAnimationFrame(raf);
      items.forEach((it) => (it.el.style.translate = it.el.style.scale = it.el.style.clipPath = ""));
    };
  }, []);

  return (
    <main className="image-parallax" ref={rootRef}>
      <div className="image-parallax__modes">
        {(["inner", "move"] as Mode[]).map((m) => (
          <button key={m} className={m === mode ? "is-active" : ""} onClick={() => setMode(m)}>
            {m === "inner" ? "Inner (frame fixed)" : "Move (whole image)"}
          </button>
        ))}
      </div>

      <section className="image-parallax__intro">
        <h1>Images drift as you scroll</h1>
      </section>

      <section className="image-parallax__row">
        <img data-parallax src="/photos/photo1.jpg" alt="" className="image-parallax__wide" />
      </section>

      <section className="image-parallax__row image-parallax__row--pair">
        <img data-parallax="0.2" src="/photos/photo3.jpg" alt="" />
        <div className="image-parallax__text">
          <p>Each image can set its own speed with data-parallax. This one uses 0.2, so it lags further behind.</p>
        </div>
      </section>

      <section className="image-parallax__row image-parallax__row--pair">
        <div className="image-parallax__text">
          <p>A negative value makes the image move faster than the page, as if it floats above it.</p>
        </div>
        <img data-parallax="-0.15" src="/photos/photo4.jpg" alt="" />
      </section>

      {/* Bitişik bloklar: inner modda görsel kayarken bile aralarında boşluk açılmaz */}
      <section className="image-parallax__strip">
        <div className="image-parallax__band">Tight layout</div>
        <img data-parallax src="/photos/photo5.jpg" alt="" />
        <div className="image-parallax__band image-parallax__band--lime">No gaps</div>
      </section>

      <section className="image-parallax__row">
        <img data-parallax src="/photos/photo6.jpg" alt="" className="image-parallax__wide" />
      </section>

      <section className="image-parallax__intro">
        <p>End</p>
      </section>
    </main>
  );
}

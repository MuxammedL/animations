/*
 * Story Zoom
 * Referans: chande-story.js ("06 years" bölümü, 'bl' modu).
 * Görsel çerçevesi ekrana yapışır (sticky); yapışık kaldığı sürece scroll, sıradaki görseli
 * SOL ALT köşeden büyütür. Önce renk blokları (Shape Reveal paleti) sırayla köşeden açılır,
 * tren gibi; son vagon yeni görseldir ve çerçeveyi kaplayınca bir sonraki aşamaya geçilir.
 * Çerçeveyi kaplayan blok, altındaki her şeyi gizler (gereksiz çizim yok).
 * Görseller hücre içinde dikey kayar (parallax), yapışma öncesi ve sonrası da devam eder.
 */
import { useEffect, useRef } from "react";
import { REVEAL_CONFIG } from "../ShapeReveal/revealPlayer";
import "./StoryZoom.css";

const CONFIG = {
  stepScroll: 1, // her görsel için scroll mesafesi (× çerçeve yüksekliği)
  slide: 10, // hücre içi kayma (% hücre yüksekliği)
  zoom: 1.2, // kayma payı için hücre içi büyütme
  lag: 0.12, // renk blokları arası gecikme (aşama oranı)
};

const IMAGES = ["/photos/photo2.jpg", "/photos/photo5.jpg", "/photos/photo1.jpg"];

const ease = (q: number) => {
  q = Math.min(1, Math.max(0, q));
  return 1 - (1 - q) ** 3;
};

export default function StoryZoom() {
  const sectionRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const media = mediaRef.current!;
    const cells = [...media.querySelectorAll<HTMLElement>(".story-zoom__cell")];
    const imgs = cells.map((c) => c.querySelector("img")!);
    const bands = [...media.querySelectorAll<HTMLElement>(".story-zoom__band")];
    const n = imgs.length - 1;
    let W = 0;
    let H = 0;
    let stick = 0;
    let pin = 0;
    let raf = 0;

    const place = (el: HTMLElement, x: number, y: number, w: number, h: number, z = "") => {
      el.style.visibility = "visible";
      el.style.zIndex = z;
      el.style.left = `${x.toFixed(2)}px`;
      el.style.top = `${y.toFixed(2)}px`;
      el.style.width = `${w.toFixed(2)}px`;
      el.style.height = `${h.toFixed(2)}px`;
    };
    const hide = (el: HTMLElement) => (el.style.visibility = "hidden");

    const paint = () => {
      raf = 0;
      // yapışma mesafesi: çerçevenin ekran üstüne yapıştığı andan itibaren kaç px kaydırıldı
      const top = section.getBoundingClientRect().top; // çerçeve bölümün en üstünde başlar (sticky offsetTop yanıltır)
      const raw = stick - top;
      const t = Math.min(pin, Math.max(0, raw));
      const x = (t / pin) * n;
      const xr = Math.min(n + 1.5, Math.max(-1.5, (raw / pin) * n)); // parallax: yapışma dışında da sürer
      const k = Math.min(n - 1, Math.floor(x)); // arka plandaki görsel
      const f = x - k; // k + 1 ne kadar büyüdü (0..1)

      const nb = bands.length;
      const span = 1 + nb * CONFIG.lag; // ilk blok hemen başlar, görsel aşama sonunda biter
      let full = -1;
      bands.forEach((b, j) => {
        const q = ease(f * span - j * CONFIG.lag);
        if (t <= 0 || q <= 0.001 || f >= 1) return hide(b);
        if (q >= 0.999) full = j;
        place(b, 0, H - H * q, W * q, H * q);
      });
      bands.forEach((b, j) => j < full && hide(b)); // kaplayan bloğun altındakiler görünmez
      const qi = t <= 0 ? 0 : ease(f * span - nb * CONFIG.lag);

      cells.forEach((el, i) => {
        if (i === k) {
          place(el, 0, 0, W, H);
          if (full >= 0) hide(el);
        } else if (i === k + 1 && qi > 0.001) {
          place(el, 0, H - H * qi, W * qi, H * qi, "2");
        } else return hide(el);
        // görselin ömrü boyunca hücre içinde aşağıdan yukarı kayar
        const u = Math.min(1.3, Math.max(-0.3, (xr - (i - 1)) / 2));
        imgs[i].style.transform = `translate3d(0, ${((0.5 - u) * CONFIG.slide).toFixed(2)}%, 0) scale(${CONFIG.zoom})`;
      });
    };

    const measure = () => {
      W = media.clientWidth;
      H = media.clientHeight;
      stick = parseFloat(getComputedStyle(media).top) || 0;
      pin = Math.round(H * CONFIG.stepScroll * n);
      section.style.setProperty("--story-pin", `${pin}px`);
      paint();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(section);
    addEventListener("scroll", onScroll, { passive: true });
    measure();
    return () => {
      ro.disconnect();
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <main className="story-zoom">
      <section className="story-zoom__space">
        <p>Scroll down</p>
      </section>
      <section className="story-zoom__section" ref={sectionRef}>
        <div className="story-zoom__col">
          <p className="story-zoom__eyebrow">Our story</p>
          <h2>
            06
            <br />
            years
          </h2>
          <p>Each new picture grows out of the bottom-left corner, led by a train of color blocks, while the frame stays pinned.</p>
        </div>
        <div className="story-zoom__media" ref={mediaRef}>
          {IMAGES.map((src) => (
            <span key={src} className="story-zoom__cell">
              <img src={src} alt="" />
            </span>
          ))}
          {REVEAL_CONFIG.colors.map((c) => (
            <span key={c} className="story-zoom__band" style={{ background: c }} />
          ))}
        </div>
      </section>
      <section className="story-zoom__space">
        <p>End</p>
      </section>
    </main>
  );
}

/*
 * Member Ring
 * Referans: chande-members.js ("Key members"). Fotoğrafın çevresindeki neon yay bir
 * İLERLEME ÇUBUĞU: bir tur dolunca (6 sn) sıradaki kişiye geçilir, liste döner.
 * Görsel değişimi: renk katmanları merkezden halka halka yayılır (her biri bir öncekinin
 * üstüne), son katman yeni fotoğraftır (canvas). Yazılar: eskisi yukarı kayıp söner,
 * yenisi alttan gelir ve kod sembollerinden çözülür (Scramble Text). Satırlar sırayla.
 * Sadece ekrandayken çalışır.
 */
import { useEffect, useRef } from "react";
import { scramble } from "../ScrambleText/scramble";
import { REVEAL_CONFIG } from "../ShapeReveal/revealPlayer";
import "./MemberRing.css";

const CONFIG = {
  duration: 6000, // ms: ilerleme çubuğunun bir turu
  ring: 750, // ms: her renk halkasının kutuyu doldurması
  stagger: 120, // ms: halkalar arası gecikme
};

const MEMBERS = [
  { name: "Mira Sol", role: "Art director", meta: "1994 - Lisbon", img: "/photos/photo1.jpg" },
  { name: "Ilan Reyes", role: "Motion lead", meta: "1991 - Oaxaca", img: "/photos/photo3.jpg" },
  { name: "Tove Lind", role: "Producer", meta: "1996 - Bergen", img: "/photos/photo5.jpg" },
  { name: "Kai Moreno", role: "Developer", meta: "1993 - Valencia", img: "/photos/photo2.jpg" },
];

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

// Görseli kare canvas'a "cover" olarak çizer
const cover = (src: string, w: number) =>
  new Promise<HTMLCanvasElement | null>((res) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = w;
      const k = Math.max(w / im.naturalWidth, w / im.naturalHeight);
      c.getContext("2d")!.drawImage(im, (w - im.naturalWidth * k) / 2, (w - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
      res(c);
    };
    im.onerror = () => res(null);
    im.src = src;
  });

// Merkezden yayılan renk halkaları, en son yeni görsel
function radial(face: HTMLElement, from: HTMLCanvasElement | null, to: HTMLCanvasElement) {
  return new Promise<HTMLCanvasElement>((res) => {
    const w = to.width;
    const cv = document.createElement("canvas");
    cv.width = cv.height = w;
    cv.className = "member-ring__shape";
    face.append(cv);
    const ctx = cv.getContext("2d")!;
    const colors = REVEAL_CONFIG.colors;
    const n = colors.length;
    const R = (w / 2) * Math.SQRT2;
    const total = n * CONFIG.stagger + CONFIG.ring;
    const t0 = performance.now();
    const frame = (now: number) => {
      const t = now - t0;
      ctx.clearRect(0, 0, w, w);
      if (from) ctx.drawImage(from, 0, 0, w, w);
      for (let k = 0; k <= n; k++) {
        const p = ease(Math.min(1, Math.max(0, (t - k * CONFIG.stagger) / CONFIG.ring)));
        if (p <= 0) break;
        ctx.save();
        ctx.beginPath();
        ctx.arc(w / 2, w / 2, p * R, 0, Math.PI * 2);
        if (k < n) {
          ctx.fillStyle = colors[k];
          ctx.fill();
        } else {
          ctx.clip();
          ctx.drawImage(to, 0, 0, w, w);
        }
        ctx.restore();
      }
      if (t < total) requestAnimationFrame(frame);
      else res(cv);
    };
    requestAnimationFrame(frame);
  });
}

export default function MemberRing() {
  const boxRef = useRef<HTMLDivElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const barRef = useRef<SVGCircleElement>(null);
  const nameRef = useRef<HTMLParagraphElement>(null);
  const roleRef = useRef<HTMLParagraphElement>(null);
  const metaRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const box = boxRef.current!;
    const face = faceRef.current!;
    const img = imgRef.current!;
    const bar = barRef.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alive = true;

    // yazı değişimi: eski yukarı kayıp söner, yeni alttan gelip çözülür; satırlar 90 ms arayla
    const setText = (el: HTMLElement, v: string, nth: number) => {
      const text = `[ ${v} ]`;
      if (reduced) return void (el.textContent = text);
      const curve = "cubic-bezier(.65, 0, .35, 1)";
      el.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-70%)", opacity: 0 }], { duration: 260, delay: 90 * nth, easing: curve, fill: "forwards" })
        .finished.then(() => {
          if (!alive) return;
          el.textContent = text;
          el.getAnimations().forEach((a) => a.cancel());
          el.animate([{ transform: "translateY(70%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2, .8, .2, 1)" });
          scramble(el);
        })
        .catch(() => (el.textContent = text));
    };

    const preload = setTimeout(() => MEMBERS.forEach((m) => (new Image().src = m.img)), 1500);

    let i = 0;
    let t = 0;
    let last = 0;
    let raf = 0;
    let inView = false;
    let busy = false;

    const next = async () => {
      busy = true;
      const prev = MEMBERS[i];
      i = (i + 1) % MEMBERS.length;
      const m = MEMBERS[i];
      setText(nameRef.current!, m.name, 0);
      setText(roleRef.current!, m.role, 1);
      setText(metaRef.current!, m.meta, 2);
      if (!reduced) {
        const w = Math.round(face.offsetWidth * Math.min(devicePixelRatio || 1, 2));
        const [from, to] = await Promise.all([cover(prev.img, w), cover(m.img, w)]);
        if (to && alive) {
          const cv = await radial(face, from, to);
          img.src = m.img;
          requestAnimationFrame(() => cv.remove());
        } else img.src = m.img;
      } else img.src = m.img;
      busy = false;
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      if (!busy) {
        t += dt;
        const p = Math.min(1, t / CONFIG.duration);
        bar.style.strokeDashoffset = `${100 - p * 100}`;
        if (p >= 1) {
          t = 0;
          next().then(() => (bar.style.strokeDashoffset = "100"));
        }
      }
      if (inView) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        last = 0;
        if (inView && !raf && !reduced) raf = requestAnimationFrame(tick);
      },
      { rootMargin: "100px 0px" },
    );
    io.observe(box);
    if (reduced) bar.style.strokeDashoffset = "0";

    return () => {
      alive = false;
      io.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(preload);
    };
  }, []);

  const m = MEMBERS[0];
  return (
    <section className="member-ring">
      <div className="member-ring__disc" ref={boxRef}>
        <h2>Key members</h2>
        <div className="member-ring__row">
          <p ref={nameRef}>[ {m.name} ]</p>
          <div className="member-ring__face" ref={faceRef}>
            <img ref={imgRef} src={m.img} alt="" />
            {/* pathLength=100: dashoffset 100 → 0 = boş → dolu */}
            <svg className="member-ring__arc" viewBox="0 0 100 100" aria-hidden="true">
              <circle ref={barRef} cx="50" cy="50" r="53" pathLength="100" />
            </svg>
          </div>
          <p ref={roleRef}>[ {m.role} ]</p>
        </div>
        <p className="member-ring__meta" ref={metaRef}>
          [ {m.meta} ]
        </p>
      </div>
    </section>
  );
}

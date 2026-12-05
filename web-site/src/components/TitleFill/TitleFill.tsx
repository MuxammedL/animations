/*
 * Title Fill
 * Referans: chande-titlefx.js (unitedcarriers.com tarzı). Büyük metin scroll ile
 * satır satır boyanır; boyama kenarında yeşil bir şerit ve Bayer 8×8 dither'lı
 * pikselli geçiş var.
 *
 * Metin kelimelere bölünür, kelimeler GÖRÜNEN satırlara göre gruplanır. Her satırın
 * kendi ilerlemesi vardır: satırın üstü ekranın `start` noktasına gelince başlar,
 * `end` noktasında biter -> alttaki satır doğal olarak geride kalır.
 *
 * Boyama bir KARIŞIM KATMANI ile yapılır (açık zeminde mix-blend-mode: lighten):
 * gerçek yazı hep siyahtır ve hiç yeniden çizilmez; lighten = max(zemin, katman) ->
 * yazının olduğu yerde katmanın rengi, zeminde zemin görünür. Scroll sırasında
 * sadece iki bloğun transform'u değişir (compositor, yeniden çizim yok).
 * Koyu zeminde yazı beyaz olur ve darken kullanılır.
 */
import { useEffect, useRef } from "react";
import "./TitleFill.css";

const CONFIG = {
  color: "#000000", // boyandıktan sonraki renk (açık zemin)
  accent: "#68f12b", // boyama kenarındaki şerit
  base: "#000000", // boyanmamış renk
  baseAlpha: 0.12, // boyanmamış yazının yoğunluğu
  band: 0.18, // her geçiş şeridinin genişliği, satır genişliğine oranla
  start: 0.95, // satırın üstü bu noktaya gelince başlar (0 = ekran üstü, 1 = alt)
  end: 0.45, // bu noktaya gelince biter
  smooth: 0.2, // 0..1 takip yumuşaklığı (1 = anında)
  dither: true, // geçiş yumuşak gradyan yerine piksel
  ditherSize: 4, // bir dither hücresi (px)
};

type RGB = number[];
type LineState = {
  top: number;
  h: number;
  left: number;
  right: number;
  width: number;
  p: number;
  word: HTMLElement;
  W?: number;
  dw?: number;
  b?: number;
  o?: number;
  run?: number;
  done?: HTMLElement;
  band?: HTMLElement;
  key?: number;
};
type Title = { el: HTMLElement; words: HTMLElement[]; lines: LineState[]; layers: HTMLElement[]; on: boolean };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// başlığın arkasındaki gerçek zemin rengi (opak arka planı olan en yakın ata)
function backdrop(el: HTMLElement): RGB {
  for (let e: HTMLElement | null = el; e; e = e.parentElement) {
    const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
    if (m && (m[3] === undefined || +m[3] > 0.5)) return m.slice(0, 3).map(Number);
  }
  return [255, 255, 255];
}

// yarı saydam rengi zeminle önceden karıştır (karışım katmanı opak renk ister)
function solidOver(hex: string, alpha: number, bg: RGB) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h.slice(0, 6), 16) || 0;
  const k = clamp01(alpha);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * k + bg[i] * (1 - k)));
  return `rgb(${c.join(",")})`;
}

// Dither rampası: `cols` sütun × 8 satır; Bayer eşiği < 1 − t ise hücre renkli
// -> solda dolu, sağa doğru seyrelir.
const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
];
const ramps = new Map<string, string>();
function ramp(cols: number, color: string) {
  const key = `${cols}|${color}`;
  const cached = ramps.get(key);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = cols;
  c.height = 8;
  const g = c.getContext("2d")!;
  g.fillStyle = color;
  for (let x = 0; x < cols; x++) {
    const t = (x + 0.5) / cols;
    for (let y = 0; y < 8; y++) if ((BAYER[y * 8 + (x % 8)] + 0.5) / 64 < 1 - t) g.fillRect(x, y, 1, 1);
  }
  const url = `url(${c.toDataURL()})`;
  ramps.set(key, url);
  return url;
}

// Metni kelimelere böl (boşluklar düz text node olarak kalır)
function split(el: HTMLElement) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) if (walker.currentNode.nodeValue?.trim()) nodes.push(walker.currentNode as Text);
  nodes.forEach((t) => {
    const frag = document.createDocumentFragment();
    (t.nodeValue ?? "").split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
      else {
        const w = document.createElement("span");
        w.className = "tfx-w";
        w.textContent = part;
        frag.appendChild(w);
      }
    });
    t.replaceWith(frag);
  });
  return [...el.querySelectorAll<HTMLElement>(".tfx-w")];
}

const lum = (c: RGB) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;

function build(t: Title) {
  t.layers.forEach((n) => n.remove());
  t.layers = [];
  const bg = backdrop(t.el);
  const dark = lum(bg) < 0.45;
  t.el.classList.remove("tfx-on", "tfx-dark");
  const own = getComputedStyle(t.el).color;
  const lineColors = t.lines.map((l) => getComputedStyle(l.word).color);
  t.el.classList.add("tfx-on");
  t.el.classList.toggle("tfx-dark", dark);

  const bas = dark ? solidOver("#ffffff", CONFIG.baseAlpha, bg) : solidOver(CONFIG.base, CONFIG.baseAlpha, bg);
  const acc = CONFIG.accent;
  const dz = Math.max(1, Math.round(CONFIG.ditherSize));
  const pad = (parseFloat(getComputedStyle(t.el).fontSize) || 16) * 0.2; // harf taşmaları
  const L = t.lines;
  const mid = (i: number) => L[i].top + L[i].h / 2;
  // tüm katmanlar metin bloğunun tamamı kadar geniş (uzun satırın taşan harfleri de örtülsün)
  const x0 = Math.min(...L.map((l) => l.left)) - pad;
  const W = Math.max(...L.map((l) => l.right)) + pad - x0;

  L.forEach((l, i) => {
    // satırın kendi rengi varsa (vurgulu kelimeler) o renge boyanır
    const fin = lineColors[i] !== own ? lineColors[i] : dark ? own : CONFIG.color;
    // dikey alan: üst satırın ortasından alt satırın ortasına (ilk / son satır genişletilir)
    const y0 = i ? (mid(i - 1) + mid(i)) / 2 : mid(i) - l.h * 0.36;
    const y1 = i < L.length - 1 ? (mid(i) + mid(i + 1)) / 2 : mid(i) + l.h * 0.65;
    const cols = Math.max(1, Math.round((CONFIG.band * l.width) / dz));
    const b = CONFIG.dither ? cols * dz : Math.max(1, CONFIG.band * l.width);

    const layer = document.createElement("i");
    layer.className = "tfx-ln";
    layer.setAttribute("aria-hidden", "true");
    Object.assign(layer.style, { left: `${x0}px`, top: `${y0}px`, width: `${W}px`, height: `${y1 - y0}px`, background: bas });

    const done = document.createElement("i"); // boyanmış blok
    done.style.width = `${W + 2 * pad}px`;
    done.style.background = fin;

    const band = document.createElement("i"); // [yazı rengi → vurgu][vurgu → boyanmamış]
    band.style.width = `${2 * b}px`;
    if (CONFIG.dither) {
      band.style.backgroundImage = `${ramp(cols, fin)}, ${ramp(cols, acc)}, linear-gradient(90deg, ${acc} ${b}px, ${bas} ${b}px)`;
      band.style.backgroundSize = `${b}px ${8 * dz}px, ${b}px ${8 * dz}px, 100% 100%`;
      band.style.backgroundPosition = `0 0, ${b}px 0, 0 0`;
      band.style.backgroundRepeat = "repeat-y, repeat-y, no-repeat";
    } else band.style.background = `linear-gradient(90deg, ${fin}, ${acc} ${b}px, ${bas} ${2 * b}px)`;

    layer.append(done, band);
    t.el.append(layer);
    t.layers.push(layer);
    Object.assign(l, { W, dw: W + 2 * pad, b, o: l.left - pad - x0, run: l.width + 2 * pad + 2 * b, done, band, key: NaN });
  });
}

// Kelimeleri görünen satırlara grupla (aynı top = aynı satır) ve katmanları kur
function measure(t: Title) {
  const base = t.el.getBoundingClientRect();
  const lines: LineState[] = [];
  t.words.forEach((w) => {
    const r = w.getBoundingClientRect();
    const top = r.top - base.top;
    let ln = lines.find((l) => Math.abs(l.top - top) < r.height / 4);
    if (!ln) {
      ln = { top, h: r.height, left: Infinity, right: -Infinity, width: 1, p: t.lines[lines.length]?.p ?? 0, word: w };
      lines.push(ln);
    }
    ln.left = Math.min(ln.left, r.left - base.left);
    ln.right = Math.max(ln.right, r.right - base.left);
  });
  lines.forEach((l) => (l.width = Math.max(1, l.right - l.left)));
  t.lines = lines;
  build(t);
}

function paint(t: Title) {
  const dpr = devicePixelRatio || 1;
  t.lines.forEach((l) => {
    if (!l.band || !l.done) return;
    // p = 0 -> şerit satır başının hemen önünde, p = 1 -> satır sonunun arkasında
    let x = l.o! - 2 * l.b! + l.p * l.run!;
    if (l.p <= 0) x = -2 * l.b! - 1;
    else if (l.p >= 1) x = l.W! + 1;
    x = Math.round(x * dpr) / dpr;
    if (l.key === x) return;
    l.key = x;
    l.band.style.transform = `translate3d(${x}px,0,0)`;
    l.done.style.transform = `translate3d(${x - l.dw!}px,0,0)`;
  });
}

function goals(t: Title) {
  const vh = innerHeight;
  const a = CONFIG.start * vh;
  const span = Math.max(1, (CONFIG.start - CONFIG.end) * vh);
  const top = t.el.getBoundingClientRect().top;
  return t.lines.map((l) => clamp01((a - (top + l.top)) / span));
}

export default function TitleFill() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = [...root.querySelectorAll<HTMLElement>("[data-title-fill]")];
    const originals = els.map((el) => el.innerHTML);

    const titles: Title[] = els.map((el) => {
      const t: Title = { el, words: split(el), lines: [], layers: [], on: false };
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.classList.add("tfx-on");
      measure(t);
      goals(t).forEach((g, i) => (t.lines[i].p = g)); // sayfa ortasında açılırsa doğrudan doğru durum
      paint(t);
      return t;
    });

    let raf = 0;
    let last = 0;
    function frame(now: number) {
      raf = 0;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      const ease = 1 - Math.pow(1 - Math.min(Math.max(CONFIG.smooth, 0.01), 1), dt * 60);
      let moving = false;
      for (const t of titles) {
        if (!t.on) continue;
        const g = goals(t);
        t.lines.forEach((l, i) => {
          l.p += (g[i] - l.p) * ease;
          if (Math.abs(g[i] - l.p) < 0.001) l.p = g[i];
          else moving = true;
        });
        paint(t);
      }
      if (moving) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const remeasure = () => {
      titles.forEach((t) => {
        measure(t);
        paint(t);
      });
      kick();
    };

    const ro = new ResizeObserver(remeasure);
    titles.forEach((t) => ro.observe(t.el));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const t = titles.find((x) => x.el === e.target);
          if (t) t.on = e.isIntersecting;
        });
        kick();
      },
      { rootMargin: "20% 0px" },
    );
    titles.forEach((t) => io.observe(t.el));
    window.addEventListener("scroll", kick, { passive: true });
    let alive = true;
    document.fonts?.ready.then(() => alive && remeasure());

    return () => {
      alive = false;
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", kick);
      cancelAnimationFrame(raf);
      els.forEach((el, i) => {
        el.classList.remove("tfx-on", "tfx-dark");
        el.innerHTML = originals[i];
      });
    };
  }, []);

  return (
    <main className="title-fill" ref={rootRef}>
      <section className="title-fill__space">
        <p>Scroll down</p>
      </section>

      <section className="title-fill__section">
        <p className="title-fill__text" data-title-fill>
          We bring together young designers and developers for three days of building, learning and{" "}
          <span className="title-fill__accent">sharing</span> what they love.
        </p>
      </section>

      <section className="title-fill__section title-fill__section--dark">
        <p className="title-fill__text" data-title-fill>
          Every line fills in on its own, so the paragraph reads like a wave moving down the page.
        </p>
      </section>

      <section className="title-fill__space">
        <p>End</p>
      </section>
    </main>
  );
}

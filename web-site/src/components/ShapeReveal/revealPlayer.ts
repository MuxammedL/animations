/*
 * Shape reveal oynatıcısı. Referans: chande-reveal.js.
 * Bir kutudaki görseli, köşeden çapraz uçan renkli şekil "treni" ile değiştirir;
 * trenin SON vagonu yeni görseldir.
 *
 * Korunan üç kural:
 *   1. Üç vuruş: görsel durur → şekiller köşeden akar → yeni görsel belirir.
 *      Yeni görsel trenin ilk değil, son vagonudur.
 *   2. Köşe bloğu: her katman uzak köşeye yapışık bir dikdörtgendir, sadece yakın
 *      köşe içeri kayar. Tüm kare çapraz kaydırılırsa iki katman arasında karşı
 *      köşeler hep açık kalır.
 *   3. Tek akıcı hareket = tek eğri. coverHold = 0 iken giriş / çıkış ayrılmaz,
 *      yoksa tren ortada takılır.
 * Görsel vagonu hep scale 1'de yerine oturur; katman kaldırılınca piksel kayması olmaz.
 */

export const REVEAL_CONFIG = {
  colors: ["#68f12b", "#f4f3eb", "#236c3c", "#c4ff6b", "#182220"],
  gap: 0.1, // iki katman arası boşluk, bir katmanın yoluna oranla
  gapFalloff: 1, // 1 = eşit boşluk; < 1 = sonraki katmanlar sıklaşır
  easing: "power3" as Easing,
  easeMode: "inOut" as "in" | "out" | "inOut" | "hold",
  speed: 0.25,
  duration: 790, // bir katmanın temel süresi (ms, speed'e bölünmeden önce)
  coverHold: 0, // ilk katman kutuyu tamamen örttüğünde bekleme (ms)
  carFit: "scale" as "scale" | "crop", // scale = yeni görsel açılan alana sığar · crop = yerinde açılır
  dither: true, // düz renkleri Bayer 16×16 ile dither'la
};

type Easing = "linear" | "sine" | "power2" | "power3" | "power4" | "expo" | "circ" | "back";

const BASE: Record<Easing, (t: number) => number> = {
  linear: (t) => t,
  sine: (t) => 1 - Math.cos((t * Math.PI) / 2),
  power2: (t) => t * t,
  power3: (t) => t * t * t,
  power4: (t) => t * t * t * t,
  expo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  circ: (t) => 1 - Math.sqrt(1 - t * t),
  back: (t) => 2.70158 * t * t * t - 1.70158 * t * t,
};
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

function curve(t: number) {
  const x = clamp01(t);
  const f = BASE[REVEAL_CONFIG.easing];
  const mode = REVEAL_CONFIG.easeMode;
  if (mode === "hold") return x >= 1 ? 1 : 0;
  if (REVEAL_CONFIG.easing === "linear") return x;
  if (mode === "in") return f(x);
  if (mode === "out") return 1 - f(1 - x);
  return x < 0.5 ? f(2 * x) / 2 : 1 - f(2 - 2 * x) / 2;
}

type Timing = { n: number; cum: number[]; tail: number; span: number; legIn: number; legOut: number; cover: number; anim: number };

// Tren: şekil 1 → … → şekil n → [yeni görsel]. cum[j] = ilk vagondan j'ye mesafe;
// head -1'den (ilk vagon dışarıda) tail'e (görsel vagonu yerinde) gider.
function timing(nColors: number): Timing {
  const n = Math.max(0, nColors);
  const speed = Math.max(0.05, REVEAL_CONFIG.speed);
  const dur = REVEAL_CONFIG.duration / speed;
  const cum = [0];
  let gap = Math.max(0.05, REVEAL_CONFIG.gap);
  const falloff = Math.min(1, Math.max(0.2, REVEAL_CONFIG.gapFalloff));
  for (let j = 0; j < n; j++) {
    cum.push(cum[j] + Math.min(0.95, gap));
    gap *= falloff;
  }
  const tail = cum[n];
  const span = 1 + tail;
  // Katman sayısı değişse de hız hissi aynı kalsın
  const move = (dur * span) / 2;
  const legIn = move / span;
  const legOut = (move * tail) / span;
  const cover = Math.max(0, REVEAL_CONFIG.coverHold) / speed;
  return { n, cum, tail, span, legIn, legOut, cover, anim: legIn + cover + legOut };
}

function headAt(T: Timing, local: number) {
  if (T.cover <= 0) return -1 + curve(local / T.anim) * T.span;
  if (local <= T.legIn) return -1 + curve(local / T.legIn);
  if (local <= T.legIn + T.cover) return 0;
  return curve((local - T.legIn - T.cover) / T.legOut) * T.tail;
}

// Kutunun köşegeni boyunca yön (sağ-alttan sol-üste)
function direction(W: number, H: number) {
  const rad = ((180 - (Math.atan2(H, W) * 180) / Math.PI) * Math.PI) / 180;
  return { x: Math.cos(rad), y: -Math.sin(rad) };
}

function legFor(dir: { x: number; y: number }, W: number, H: number) {
  const ax = Math.abs(dir.x);
  const ay = Math.abs(dir.y);
  return Math.min(ax > 1e-6 ? W / ax : Infinity, ay > 1e-6 ? H / ay : Infinity);
}

// Köşe bloğu: uzak köşeye yapışık; at ≥ 0 ise kutuyu tamamen örter
function cornerBlock(at: number, dir: { x: number; y: number }, W: number, H: number) {
  const leg = legFor(dir, W, H);
  const dx = dir.x * at * leg;
  const dy = dir.y * at * leg;
  let x0 = dx;
  let x1 = W + dx;
  if (dir.x <= 0) x1 = Math.max(x1, W);
  else x0 = Math.min(x0, 0);
  let y0 = dy;
  let y1 = H + dy;
  if (dir.y <= 0) y1 = Math.max(y1, H);
  else y0 = Math.min(y0, 0);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// Bayer 16×16 (Figma shader'ı ile aynı çeyrek sırası)
const N = 16;
const BAYER = (() => {
  const build = (n: number): number[][] => {
    if (n === 1) return [[0]];
    const small = build(n / 2);
    const m = n / 2;
    const out: number[][] = [];
    for (let y = 0; y < n; y++) {
      out[y] = [];
      for (let x = 0; x < n; x++) {
        const qx = Math.floor(x / m);
        const qy = Math.floor(y / m);
        const q = qy === 0 && qx === 0 ? 0 : qy === 0 && qx === 1 ? 2 : qy === 1 && qx === 0 ? 3 : 1;
        out[y][x] = small[y % m][x % m] * 4 + q;
      }
    }
    return out;
  };
  const m = build(N);
  const t = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) t[y * N + x] = (m[y][x] + 0.5) / (N * N);
  return t;
})();

// Düz renkte dither yalnızca (x mod N, y mod N)'e bağlı: N×N'lik bir desen yeter
const tiles = new Map<string, HTMLCanvasElement>();
function tile(hex: string, levels: number) {
  const key = `${hex}/${levels}`;
  const cached = tiles.get(key);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, N, N);
  const img = ctx.getImageData(0, 0, N, N);
  const d = img.data;
  const L = levels - 1;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const off = (BAYER[p] - 0.5) / L;
    for (let k = 0; k < 3; k++) {
      const v = Math.round((d[i + k] / 255 + off) * L) / L;
      d[i + k] = v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  tiles.set(key, c);
  return c;
}

export type Source = HTMLCanvasElement | HTMLImageElement;
const sizeOf = (src: Source): [number, number] =>
  src instanceof HTMLImageElement ? [src.naturalWidth, src.naturalHeight] : [src.width, src.height];

function cover(src: Source, W: number, H: number) {
  const [iw, ih] = sizeOf(src);
  const s = Math.max(W / iw, H / ih);
  return { w: iw * s, h: ih * s, x: (W - iw * s) / 2, y: (H - ih * s) / 2 };
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  T: Timing,
  local: number,
  from: Source | null,
  to: Source | null,
  fills: (string | CanvasPattern)[],
  fromLeft: boolean,
  smooth: boolean,
) {
  const head = headAt(T, local);
  const dir = direction(W, H);
  if (fromLeft) dir.x = -dir.x;
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  if (from) {
    const b = cover(from, W, H);
    ctx.drawImage(from, b.x, b.y, b.w, b.h);
  }
  for (let k = 0; k < T.n; k++) {
    const at = head - T.cum[k];
    if (at <= -1) continue;
    const r = cornerBlock(at, dir, W, H);
    ctx.fillStyle = fills[k];
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  // Son vagon: yeni görsel, tüm katmanların üstünde
  const carAt = head - T.tail;
  if (carAt <= -1 || !to) return;
  const r = cornerBlock(carAt, dir, W, H);
  const left = Math.max(0, r.x);
  const top = Math.max(0, r.y);
  const vw = Math.min(W, r.x + r.w) - left;
  const vh = Math.min(H, r.y + r.h) - top;
  if (vw <= 0.5 || vh <= 0.5) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, vw, vh);
  ctx.clip();
  if (REVEAL_CONFIG.carFit === "crop") {
    const b = cover(to, W, H);
    ctx.drawImage(to, b.x, b.y, b.w, b.h);
  } else {
    ctx.imageSmoothingEnabled = smooth;
    if (smooth) ctx.imageSmoothingQuality = "high";
    const b = cover(to, vw, vh);
    ctx.drawImage(to, left + b.x, top + b.y, b.w, b.h);
  }
  ctx.restore();
}

export type PlayOptions = {
  from?: Source | null;
  to: Source;
  levels?: number; // dither seviyesi
  delay?: number;
  fromLeft?: boolean; // sol-alttan sağ-üste uç
  plain?: boolean; // renk katmanı yok, sadece yeni görsel köşeden açılır
  smooth?: boolean; // görsel vagonu yumuşak ölçeklensin (fotoğraflar için)
};

// Kutunun içine absolute bir canvas koyar, animasyon bitince kaldırır
export function playReveal(box: HTMLElement, { from = null, to, levels = 4, delay = 0, fromLeft = false, plain = false, smooth = true }: PlayOptions) {
  const colors = plain ? [] : REVEAL_CONFIG.colors;
  const T = timing(colors.length);
  const [W, H] = sizeOf(to);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:3";
  const ctx = canvas.getContext("2d")!;
  const fills = colors.map((hex) => (REVEAL_CONFIG.dither && levels >= 2 ? ctx.createPattern(tile(hex, levels), "repeat")! : hex));

  let raf = 0;
  let done = false;
  let resolve!: () => void;
  let reject!: (e: unknown) => void;
  const finished = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  // Kare başına en fazla 100ms ilerle: sekme gizlenince durur, dönünce kaldığı yerden devam eder
  let elapsed = -Math.max(0, delay);
  let last = performance.now();
  const tick = (now: number) => {
    if (done) return;
    elapsed += Math.min(100, now - last);
    last = now;
    if (elapsed >= 0 && !canvas.isConnected) box.append(canvas);
    if (elapsed >= 0) drawFrame(ctx, W, H, T, Math.min(elapsed, T.anim), from, to, fills, fromLeft, smooth);
    if (elapsed >= T.anim) {
      done = true;
      resolve();
      // çağıran gerçek görseli yerleştirdikten sonraki karede kaldır
      requestAnimationFrame(() => canvas.remove());
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return {
    finished,
    cancel() {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      canvas.remove();
      reject(new DOMException("cancelled", "AbortError"));
    },
  };
}

// Görseli kutu boyutunda bir canvas'a object-fit: cover ile çiz
export function coverCanvas(img: HTMLImageElement, w: number, h: number) {
  return new Promise<HTMLCanvasElement | null>((res) => {
    const draw = () => {
      if (!img.naturalWidth) return res(null);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * k;
      const dh = img.naturalHeight * k;
      c.getContext("2d")!.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      res(c);
    };
    if (img.complete) draw();
    else {
      img.loading = "eager";
      img.addEventListener("load", draw, { once: true });
      img.addEventListener("error", () => res(null), { once: true });
    }
  });
}

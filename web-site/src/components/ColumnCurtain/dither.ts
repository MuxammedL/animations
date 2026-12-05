// Bayer sıralı dithering (referans: chande-transition.js). Düz renk olduğu için sonuç sadece
// (x mod N, y mod N)'e bağlı: her sütuna tek bir N×N karo tekrar etmek yeter.
function bayer(n: number) {
  let m = [
    [0, 2],
    [3, 1],
  ];
  while (m.length < n) {
    const k = m.length;
    const out = Array.from({ length: k * 2 }, () => new Array<number>(k * 2));
    for (let y = 0; y < k; y++)
      for (let x = 0; x < k; x++) {
        const v = m[y][x] * 4;
        out[y][x] = v;
        out[y][x + k] = v + 2;
        out[y + k][x] = v + 3;
        out[y + k][x + k] = v + 1;
      }
    m = out;
  }
  return m;
}

const cache = new Map<string, string>();

/** Renk için dither karosu: CSS background-image değeri (N = 16 px). */
export function ditherTile(hex: string, levels = 12, N = 16) {
  const key = `${hex}|${levels}|${N}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const mat = bayer(N);
  const cvs = document.createElement("canvas");
  cvs.width = cvs.height = N;
  const ctx = cvs.getContext("2d")!;
  const img = ctx.createImageData(N, N);
  const n = parseInt(hex.replace("#", ""), 16);
  const base = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255);
  const q = Math.max(2, levels) - 1;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const t = (mat[y][x] + 0.5) / (N * N) - 0.5; // eşik [-0.5, 0.5)
      const i = (y * N + x) * 4;
      for (let c = 0; c < 3; c++) img.data[i + c] = Math.round(Math.min(1, Math.max(0, Math.round((base[c] + t / q) * q) / q)) * 255);
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  const url = `url("${cvs.toDataURL()}")`;
  cache.set(key, url);
  return url;
}

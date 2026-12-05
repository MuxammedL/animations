// Dock Loader zaman çizelgesi (referans: chande-loading.js).
// TEK SAAT: her adım duraklatılmış bir Web Animation; her karede sadece `anim.currentTime = T`
// atanır. Böylece zaman çizelgesi iki yöne sarılabilir (oynat / durdur / kaydırıcıyla sar).
//  1. çubuk ortadan iki yana açılır (clip-path)
//  2. kelimeler tek tek renk bloğuyla açılır (blok soldan kaplar, sağa çekilir)
//  3. yüzde, "gerçekçi" duraklamaları olan bir eğriyle 0 → 100 dolar
//  4. çubuk ekranın üstüne kayar ve HEADER olur: hücre renkleri değişir, yazılar döner
//     (LOADING % → saat, WORK → GALLERY, PLAY → ABOUT), menü butonu sağdan açılır
//  5. koyu zemin aşağı doğru çekilir, sayfa görünür

export const LOADER = {
  enterDelay: 120,
  enterDuration: 560,
  loadDuration: 3200,
  holdDuration: 340,
  dockDuration: 900,
  revealDuration: 820,
  swapDelay: 180,
  revealAt: 0.35,
  menuAt: 0.45,
  fillWipe: 0.7,
  tail: 200,
  ease: "cubic-bezier(0.76, 0, 0.24, 1)",
  // [t, p]: duraklamalı ilerleme eğrisi (%15 ve %50 duraklarından geçer)
  curve: [
    [0, 0],
    [0.14, 0.15],
    [0.3, 0.16],
    [0.46, 0.5],
    [0.6, 0.53],
    [0.8, 0.88],
    [0.92, 0.93],
    [1, 1],
  ] as [number, number][],
  reveal: { color: "#68f12b", startDelay: 120, stagger: 55, inDuration: 320, hold: 90, outDuration: 380, ease: "cubic-bezier(0.86, 0, 0.07, 1)" },
  colors: { ink: "#0f1513", cream: "#f5f0e3", green: "#245535", track: "#2c3a38", navDone: "#236c3c", hairline: "rgba(255,255,255,0.12)" },
};

const M = (() => {
  const S = LOADER;
  const enterStart = S.enterDelay;
  const enterEnd = enterStart + S.enterDuration;
  const loadStart = enterStart + S.enterDuration * 0.5;
  const loadEnd = loadStart + S.loadDuration;
  const dockStart = loadEnd + S.holdDuration;
  const dockEnd = dockStart + S.dockDuration;
  const revealStart = dockStart + S.dockDuration * S.revealAt;
  const revealEnd = revealStart + S.revealDuration;
  const done = Math.max(dockEnd, revealEnd);
  return { enterStart, enterEnd, loadStart, loadEnd, dockStart, dockEnd, revealStart, done, duration: done + S.tail };
})();
export const LOADER_DURATION = M.duration;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function progressAt(T: number) {
  const c = LOADER.curve;
  const t = clamp((T - M.loadStart) / LOADER.loadDuration, 0, 1);
  for (let i = 1; i < c.length; i++) {
    if (t <= c[i][0]) {
      const [ta, pa] = c[i - 1];
      const [tb, pb] = c[i];
      const u = (t - ta) / (tb - ta || 1);
      return pa + (pb - pa) * (u * u * (3 - 2 * u));
    }
  }
  return 1;
}

export type LoaderEls = {
  bar: HTMLElement;
  brand: HTMLElement;
  track: HTMLElement;
  fill: HTMLElement;
  nav1: HTMLElement;
  nav2: HTMLElement;
  menu: HTMLElement;
  backdrop: HTMLElement;
  pct: HTMLElement;
  brandFlip: HTMLElement;
  navFlips: HTMLElement[];
  words: HTMLElement[];
};

/** Adımları kurar; dönen apply(T) her şeyi T anına getirir. */
export function buildLoader(el: LoaderEls) {
  const S = LOADER;
  const C = S.colors;
  const anims: Animation[] = [];
  const step = (target: Element, frames: Keyframe[], delay: number, duration: number, easing = S.ease) => {
    const a = target.animate(frames, { duration, delay, easing, fill: "both" });
    a.pause();
    anims.push(a);
  };
  const T0 = "rgba(0,0,0,0)";
  const d = S.dockDuration;
  step(el.bar, [{ clipPath: "inset(0 50% 0 50%)" }, { clipPath: "inset(0 0 0 0)" }], M.enterStart, S.enterDuration);
  // çubuk dikey ortadan üste (konteyner yüksekliğinin yarısı)
  step(el.bar, [{ transform: "translateY(calc(var(--h) / 2 - var(--bar) / 2))" }, { transform: "translateY(0)" }], M.dockStart, d);
  step(el.brand, [{ backgroundColor: T0, color: C.cream, borderColor: C.hairline }, { backgroundColor: C.cream, color: C.green, borderColor: T0 }], M.dockStart, d);
  step(el.track, [{ backgroundColor: T0, borderColor: C.hairline }, { backgroundColor: C.ink, borderColor: T0 }], M.dockStart, d);
  step(el.fill, [{ transform: "translateX(0)" }, { transform: "translateX(101%)" }], M.dockStart, d * S.fillWipe);
  step(el.nav1, [{ backgroundColor: T0, borderColor: C.hairline }, { backgroundColor: C.track, borderColor: T0 }], M.dockStart, d);
  step(el.nav2, [{ backgroundColor: T0, borderColor: C.hairline }, { backgroundColor: C.navDone, borderColor: T0 }], M.dockStart, d);
  for (const f of [el.brandFlip, ...el.navFlips])
    step(f, [{ transform: "translateY(0)" }, { transform: "translateY(calc(-1 * (var(--fh) + var(--fg))))" }], M.dockStart + S.swapDelay, d - S.swapDelay);
  step(el.menu, [{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0)" }], M.dockStart + d * S.menuAt, d * 0.6);
  step(el.backdrop, [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(100% 0 0 0)" }], M.revealStart, S.revealDuration);

  // kelime blok reveal: blok soldan kaplar, sabit durur, sağa çekilir; yazı tam kaplıyken belirir
  const R = S.reveal;
  const total = R.inDuration + R.hold + R.outDuration;
  const a = R.inDuration / total;
  const b = (R.inDuration + R.hold) / total;
  el.words.forEach((w, i) => {
    const at = M.enterEnd + R.startDelay + i * R.stagger;
    step(w.querySelector(".dock-loader__wb")!, [
      { transform: "scaleX(0)", transformOrigin: "left center", offset: 0, easing: R.ease },
      { transform: "scaleX(1)", transformOrigin: "left center", offset: a, easing: "linear" },
      { transform: "scaleX(1)", transformOrigin: "right center", offset: b, easing: R.ease },
      { transform: "scaleX(0)", transformOrigin: "right center", offset: 1 },
    ], at, total, "linear");
    step(w.querySelector(".dock-loader__wt")!, [
      { opacity: 0, offset: 0 },
      { opacity: 0, offset: a },
      { opacity: 1, offset: Math.min(1, a + 0.0001) },
      { opacity: 1, offset: 1 },
    ], at, total, "linear");
  });

  const apply = (T: number) => {
    T = clamp(T, 0, M.duration);
    for (const an of anims) an.currentTime = T;
    const p = progressAt(T);
    el.fill.style.width = `${(p * 100).toFixed(2)}%`;
    el.pct.textContent = `${Math.round(p * 100)}%`;
    return T >= M.done;
  };
  return { apply, destroy: () => anims.forEach((an) => an.cancel()) };
}

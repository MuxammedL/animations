// Harfleri kod işaretlerine çevirip soldan sağa çözen yardımcı (chande-scramble.js).
// ScrambleText ve ScrollSteps kullanır.
const GLYPHS = "!<>-_\\/[]{}=+*^?#%&$01";

type State = {
  nodes: Text[];
  original: string[];
  raf: number;
  lockedMinWidth: string | null;
};

export const scrambleStates = new WeakMap<HTMLElement, State>();

function textNodes(el: HTMLElement) {
  const out: Text[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (node.nodeValue?.trim()) out.push(node);
  }
  return out;
}

// Öğedeki yazıyı karıştırıp soldan sağa çözer (yalnızca text node'ları değiştirir, alt etiketler kalır)
export function scramble(el: HTMLElement, delay = 0) {
  let st = scrambleStates.get(el);
  // Yazı değiştirildiyse (textContent = yeni metin) eski node'lar ayrılmıştır: baştan oku
  if (st && st.nodes.some((n) => !el.contains(n))) {
    cancelAnimationFrame(st.raf);
    if (st.lockedMinWidth !== null) el.style.minWidth = st.lockedMinWidth;
    st = undefined;
  }
  if (!st) {
    const nodes = textNodes(el);
    st = { nodes, original: nodes.map((n) => n.nodeValue ?? ""), raf: 0, lockedMinWidth: null };
    scrambleStates.set(el, st);
  }
  const s = st;
  const total = s.original.reduce((a, t) => a + t.length, 0);
  if (!total) return;
  cancelAnimationFrame(s.raf);

  if (s.lockedMinWidth === null) {
    s.lockedMinWidth = el.style.minWidth;
    el.style.minWidth = `${el.getBoundingClientRect().width}px`;
  }

  const start = performance.now() + delay;
  const duration = 260 + total * 18;

  const tick = (now: number) => {
    const k = Math.max(0, (now - start) / duration);
    let seen = 0;
    s.nodes.forEach((node, i) => {
      const src = s.original[i];
      let out = "";
      for (let c = 0; c < src.length; c++, seen++) {
        const ch = src[c];
        out += ch === " " || seen < k * total ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      node.nodeValue = out;
    });
    if (k < 1) s.raf = requestAnimationFrame(tick);
    else {
      s.nodes.forEach((node, i) => (node.nodeValue = s.original[i]));
      el.style.minWidth = s.lockedMinWidth ?? "";
      s.lockedMinWidth = null;
    }
  };

  // gecikme yoksa ilk kareyi (tamamen işaret) hemen çiz
  if (delay <= 0) tick(performance.now());
  else s.raf = requestAnimationFrame(tick);
}

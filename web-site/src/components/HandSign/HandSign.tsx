/*
 * Hand Sign
 * Referans: chande-sign.js. El yazısı imza, kalemle yazılıyormuş gibi çizilir.
 *
 * Font sadece harflerin DIŞ HATLARINI tutar, kalem yolu (yazım sırası) yoktur.
 * Yöntem: opentype.js ile her harfin gerçek dış hattı alınır; KALIN bir kalem
 * (cover × punto) bu hatlar boyunca sırayla (soldan sağa) ilerler ve harflerin
 * dolgusu için MASKE olur. Script fontun çizgileri ince olduğundan hat boyunca
 * giden kalem gövdeyi de tamamen örter -> elle yazılıyor gibi görünür.
 * Kalem hızı sabit: her hattın gecikmesi = önceki hatların toplam uzunluğu.
 * Font: Herr Von Muellerhoff (@fontsource, OFL).
 */
import { useEffect, useRef, useState } from "react";
import opentype from "opentype.js";
import fontUrl from "@fontsource/herr-von-muellerhoff/files/herr-von-muellerhoff-latin-400-normal.woff?url";
import "./HandSign.css";

const CONFIG = {
  duration: 1.4, // tüm imza için saniye (kalem hat uzunluğuna göre eşit hızda)
  cover: 0.14, // kalem kalınlığı (puntoya oranla): hat boyunca gidince gövdeyi örtecek kadar
  ease: "cubic-bezier(.45,.05,.55,.95)", // her hattaki kalem ritmi
  thin: 0.18, // çizgiyi incelt (feMorphology erode, punto 100 biriminde)
};

const SIZE = 100; // SVG koordinatındaki punto; ekrandaki boyut CSS --sign-size ile
const NS = "http://www.w3.org/2000/svg";

let fontPromise: Promise<opentype.Font> | null = null;
const loadFont = () =>
  (fontPromise ??= fetch(fontUrl)
    .then((r) => r.arrayBuffer())
    .then((buf) => opentype.parse(buf)));

let uid = 0;

async function write(box: HTMLElement, text: string, isCurrent: () => boolean) {
  box.replaceChildren();
  text = text.trim();
  if (!text) return [];
  const font = await loadFont();
  if (!isCurrent()) return [];

  const path = font.getPath(text, 0, 0, SIZE, { kerning: true, letterSpacing: -0.02 });
  const bb = path.getBoundingBox();
  const d = path.toPathData(2);
  const pad = SIZE * 0.1;
  const vb = [bb.x1 - pad, bb.y1 - pad, bb.x2 - bb.x1 + pad * 2, bb.y2 - bb.y1 + pad * 2];
  const id = `hsign${++uid}`;

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "hand-sign__svg");
  svg.setAttribute("viewBox", vb.map((v) => v.toFixed(2)).join(" "));
  svg.style.height = `calc(var(--sign-size) * ${(vb[3] / SIZE).toFixed(4)})`;
  svg.style.width = `calc(var(--sign-size) * ${(vb[2] / SIZE).toFixed(4)})`;

  const mask = document.createElementNS(NS, "mask");
  mask.id = id;
  mask.setAttribute("maskUnits", "userSpaceOnUse");
  ["x", "y", "width", "height"].forEach((k, i) => mask.setAttribute(k, String(vb[i])));

  // her "M" bir hat: kalem bunları sırayla gezer
  const contours = d.split(/(?=M)/).filter((s) => s.trim());
  const strokes = contours.map((c) => {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", c);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", "#fff");
    p.setAttribute("stroke-width", (SIZE * CONFIG.cover).toFixed(2));
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("stroke-linejoin", "round");
    mask.append(p);
    return p;
  });

  const defs = document.createElementNS(NS, "defs");
  defs.append(mask);
  const fill = document.createElementNS(NS, "path");
  fill.setAttribute("d", d);
  fill.setAttribute("fill", "currentColor");
  fill.setAttribute("mask", `url(#${id})`);

  if (CONFIG.thin > 0) {
    const f = document.createElementNS(NS, "filter");
    f.id = `${id}t`;
    f.setAttribute("filterUnits", "userSpaceOnUse"); // filtre alanı = tüm kutu, kuyruklar kesilmesin
    ["x", "y", "width", "height"].forEach((k, i) => f.setAttribute(k, String(vb[i])));
    const m = document.createElementNS(NS, "feMorphology");
    m.setAttribute("operator", "erode");
    m.setAttribute("radius", String(CONFIG.thin));
    f.append(m);
    defs.append(f);
    fill.setAttribute("filter", `url(#${f.id})`);
  }

  svg.append(defs, fill);
  box.append(svg);

  const lens = strokes.map((p) => p.getTotalLength());
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  const ms = Math.max(0.1, CONFIG.duration) * 1000;
  let acc = 0;
  const anims = strokes.map((p, i) => {
    const len = lens[i] + 1;
    p.style.strokeDasharray = `${len} ${len}`;
    p.style.strokeDashoffset = `${len}`;
    const delay = (acc / total) * ms;
    const duration = Math.max(30, (lens[i] / total) * ms);
    acc += lens[i];
    return p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], {
      delay,
      duration,
      easing: CONFIG.ease,
      fill: "both",
    });
  });

  // bitince maskeyi kaldır (yeniden çizimi ucuzlatır)
  Promise.all(anims.map((a) => a.finished))
    .then(() => {
      if (isCurrent() && fill.isConnected) fill.removeAttribute("mask");
    })
    .catch(() => {});
  return anims;
}

const NAMES = ["Art of Code", "Signature", "With love", "Thank you"];

export default function HandSign() {
  const boxRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(NAMES[0]);
  const [run, setRun] = useState(0); // aynı metni yeniden yazdırmak için

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    let current = true;
    let anims: Animation[] = [];
    write(box, text, () => current).then((a) => {
      if (current) anims = a;
      else a.forEach((x) => x.cancel());
    });
    return () => {
      current = false;
      anims.forEach((a) => a.cancel());
    };
  }, [text, run]);

  return (
    <section className="hand-sign">
      <div className="hand-sign__paper">
        <span className="hand-sign__label">Signed by</span>
        <div className="hand-sign__box" ref={boxRef} aria-label={text} />
        <span className="hand-sign__line" />
      </div>

      <div className="hand-sign__controls">
        {NAMES.map((n) => (
          <button key={n} className={n === text ? "is-active" : ""} onClick={() => (n === text ? setRun((r) => r + 1) : setText(n))}>
            {n}
          </button>
        ))}
        <input
          type="text"
          placeholder="Type a name"
          maxLength={24}
          onKeyDown={(e) => {
            if (e.key === "Enter") setText((e.target as HTMLInputElement).value || NAMES[0]);
          }}
        />
      </div>
    </section>
  );
}

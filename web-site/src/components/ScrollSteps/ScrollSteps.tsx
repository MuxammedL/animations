/*
 * Scroll Steps
 * Referans: chande-steps.js (About sayfası, etkinlik listesinin yanındaki görsel).
 * Uzun bir kutu içinde görsel sticky kalır. Görselin kutunun üstünden altına
 * kadar kat ettiği yol N adıma bölünür; hangi adımdaysan o görsel görünür.
 * Görsel değişimi Shape Reveal treniyle (sol-alttan) yapılır, altyazı (yıl / ad)
 * scramble efektiyle değişir. Animasyon sürerken başka adıma geçilirse, bu tur
 * bitince doğrudan en son adıma gidilir (adımlar tek tek sıraya girmez).
 */
import { useEffect, useRef } from "react";
import "./ScrollSteps.css";
import { scramble } from "../ScrambleText/scramble";
import { coverCanvas, playReveal } from "../ShapeReveal/revealPlayer";

const EVENTS = [
  { year: "2019", name: "First meetup", src: "/photos/photo1.jpg" },
  { year: "2020", name: "Online camp", src: "/photos/photo2.jpg" },
  { year: "2021", name: "Summer school", src: "/photos/photo3.jpg" },
  { year: "2022", name: "Design week", src: "/photos/photo4.jpg" },
  { year: "2023", name: "Hack nights", src: "/photos/photo5.jpg" },
  { year: "2024", name: "Bootcamp", src: "/photos/photo6.jpg" },
];

export default function ScrollSteps() {
  const boxRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const yearRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = boxRef.current!;
    const stick = stickRef.current!;
    const media = mediaRef.current!;
    const imgs = [...media.querySelectorAll("img")];
    const items = [...box.querySelectorAll<HTMLElement>(".scroll-steps__event")];

    let cur = 0;
    let want = 0;
    let busy = false;
    let alive = true;
    let raf = 0;
    let cancel: (() => void) | null = null;

    const caption = (i: number) => {
      const put = (el: HTMLElement | null, value: string, delay: number) => {
        if (!el || el.textContent === value) return;
        el.textContent = value;
        scramble(el, delay);
      };
      put(yearRef.current, `[ ${EVENTS[i].year} ]`, 0);
      put(nameRef.current, `[ ${EVENTS[i].name} ]`, 90);
      items.forEach((el, k) => el.classList.toggle("is-active", k === i));
    };

    const show = (i: number) => {
      imgs.forEach((im, k) => im.classList.toggle("is-on", k === i));
      cur = i;
    };

    const go = async () => {
      if (busy || want === cur || !alive) return;
      busy = true;
      const to = want;
      try {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(media.offsetWidth * dpr));
        const h = Math.max(1, Math.round(media.offsetHeight * dpr));
        const [a, b] = await Promise.all([coverCanvas(imgs[cur], w, h), coverCanvas(imgs[to], w, h)]);
        if (!b || !alive) throw 0;
        const run = playReveal(media, { from: a, to: b, levels: 8, fromLeft: true });
        cancel = run.cancel;
        await run.finished;
        show(to);
      } catch {
        if (alive) show(to);
      }
      cancel = null;
      busy = false;
      go(); // animasyon sırasında başka adıma geçildiyse
    };

    const check = () => {
      raf = 0;
      const travel = box.getBoundingClientRect().height - stick.offsetHeight;
      if (travel <= 1) return;
      const y = stick.getBoundingClientRect().top - box.getBoundingClientRect().top;
      const i = Math.floor(Math.min(0.9999, Math.max(0, y / travel)) * imgs.length);
      if (i !== want) caption(i);
      want = i;
      go();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };

    caption(0);
    show(0);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    check();

    return () => {
      alive = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      cancel?.();
    };
  }, []);

  return (
    <main className="scroll-steps">
      <section className="scroll-steps__space">
        <p>Scroll down</p>
      </section>

      <section className="scroll-steps__box" ref={boxRef}>
        <div className="scroll-steps__list">
          <h2>Six years of events</h2>
          {EVENTS.map((e) => (
            <div className="scroll-steps__event" key={e.year}>
              <span>{e.year}</span>
              <span>{e.name}</span>
            </div>
          ))}
        </div>

        <div className="scroll-steps__side">
          <div className="scroll-steps__stick" ref={stickRef}>
            <div className="scroll-steps__media" ref={mediaRef}>
              {EVENTS.map((e) => (
                <img key={e.src} src={e.src} alt={e.name} />
              ))}
            </div>
            <p className="scroll-steps__caption">
              <span ref={yearRef} />
              <span ref={nameRef} />
            </p>
          </div>
        </div>
      </section>

      <section className="scroll-steps__space">
        <p>End</p>
      </section>
    </main>
  );
}

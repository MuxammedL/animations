/*
 * Pinned Projects
 * Referans: giats.me "Selected Projects" bölümü.
 * - Başlık harf harf belirir: görünür olunca her harf %20 aşağıdan yukarı kayıp açılır
 *   (CSS transition, harf başına 50 ms gecikme).
 * - Her proje 100svh yüksekliğinde bir kart (contain: paint = kendi sınırında kırpılır).
 *   Kartın arka plan görseli scroll ile aşağı kayar (yPercent 0 → 100, scrub); böylece
 *   görsel yerinde duruyormuş gibi kalır ve sıradaki kart üstüne binerek açılır.
 * - Proje adı ve tarih yapışkan (sticky): kart boyunca ekranda kalır; sağda küçük önizleme.
 * - Üzerine gelince arka plan görseli belirginleşir (opacity 0.4 → 0.85).
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import "./PinnedProjects.css";

gsap.registerPlugin(ScrollTrigger);

const PROJECTS = [
  { title: "Northwind", date: "2025", image: "/photos/photo1.jpg" },
  { title: "Halcyon", date: "2024", image: "/photos/photo3.jpg" },
  { title: "Meridian", date: "2023", image: "/photos/photo4.jpg" },
];

// Başlık: harflere bölünür, görünür olunca sırayla belirir
function AppearTitle({ text }: { text: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.5 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return (
    <h2 ref={ref} className={`pinned-projects__title ${visible ? "is-visible" : ""}`} aria-label={text}>
      {[...text].map((c, i) => (
        <span key={i} aria-hidden="true" style={{ "--i": i } as CSSProperties}>
          {c === " " ? " " : c}
        </span>
      ))}
    </h2>
  );
}

export default function PinnedProjects() {
  const rootRef = useRef<HTMLElement>(null);
  const imageRefs = useRef<HTMLDivElement[]>([]);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const n = PROJECTS.length;
      // son kart hariç: her görsel kendi kartı ekranın üstüne geldiğinde aşağı kaymaya başlar
      imageRefs.current.slice(0, -1).forEach((img, i) => {
        gsap.fromTo(
          img,
          { yPercent: 0 },
          {
            yPercent: 100,
            ease: "none",
            scrollTrigger: {
              trigger: rootRef.current,
              start: () => `top+=${innerHeight * i} top`,
              end: () => `+=${(n - 1) * innerHeight}`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <div className="pinned-projects">
      <section className="pinned-projects__intro">
        <AppearTitle text="Selected Work" />
      </section>

      <section className="pinned-projects__list" ref={rootRef}>
        {PROJECTS.map((p, i) => {
          const last = i === PROJECTS.length - 1;
          // yapışkan alanın yüksekliği: kartın kendisi + sonraki kartlar boyunca kalsın
          const wrapStyle = { height: last ? "200svh" : `${200 + 100 * i}svh`, top: i === 0 ? 0 : "-100svh" };
          return (
            <a key={p.title} href="#" onClick={(e) => e.preventDefault()} className="pinned-projects__card">
              <div className="pinned-projects__wrap" style={wrapStyle}>
                <div className="pinned-projects__sticky">
                  <div className="pinned-projects__details">
                    <p>{p.date}</p>
                    <h3>{p.title}</h3>
                  </div>
                  <div className="pinned-projects__preview">
                    <img src={p.image} alt="" />
                  </div>
                </div>
              </div>
              <div
                className={`pinned-projects__canvas ${i === 0 ? "is-first" : ""} ${last ? "is-last" : ""}`}
                ref={(el) => {
                  if (el) imageRefs.current[i] = el;
                }}
              >
                <img src={p.image} alt="" />
              </div>
            </a>
          );
        })}
      </section>

      <section className="pinned-projects__end">
        <p>End</p>
      </section>
    </div>
  );
}

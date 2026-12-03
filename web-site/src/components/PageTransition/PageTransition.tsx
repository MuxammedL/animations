/*
 * Page Transition
 * shi-studio projesindeki sayfa geçişi (constants/const.ts → pageAnimation).
 * Eski sayfa yukarı kayıp küçülür ve kararır, yeni sayfa alttan kayarak gelir.
 * View Transitions API: document.startViewTransition + Element.animate(pseudoElement).
 * Geçiş sadece demo alanına uygulanır (view-transition-name), sidebar sabit kalır.
 * Next.js (App Router) projesinde kurulumu: ./NEXTJS.md
 */
import { useState } from "react";
import { flushSync } from "react-dom";
import "./PageTransition.css";

type Page = {
  id: string;
  label: string;
  title: string;
  text: string;
  image: string;
};

const pages: Page[] = [
  { id: "home", label: "Home", title: "Studio", text: "Brand, product and motion design.", image: "/photos/photo1.jpg" },
  { id: "works", label: "Works", title: "Works", text: "Selected projects from the last years.", image: "/photos/photo3.jpg" },
  { id: "contact", label: "Contact", title: "Contact", text: "Tell us about your next project.", image: "/photos/photo4.jpg" },
];

const DURATION = 1000;
const EASING = "cubic-bezier(0.76, 0, 0.24, 1)";
const NAME = "page-transition"; // CSS'teki view-transition-name ile aynı

// shi-studio'daki pageAnimation, root yerine demo alanının adıyla
function pageAnimation() {
  document.documentElement.animate(
    [
      { opacity: 1, scale: 1, transform: "translateY(0)" },
      { opacity: 0.5, scale: 0.9, transform: "translateY(-100px)" },
    ],
    { duration: DURATION, easing: EASING, fill: "forwards", pseudoElement: `::view-transition-old(${NAME})` },
  );

  document.documentElement.animate(
    [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }],
    { duration: DURATION, easing: EASING, fill: "forwards", pseudoElement: `::view-transition-new(${NAME})` },
  );
}

export default function PageTransition() {
  const [current, setCurrent] = useState(pages[0].id);
  const [busy, setBusy] = useState(false);
  const page = pages.find((p) => p.id === current)!;

  function navigate(id: string) {
    if (id === current || busy) return;

    // View Transitions desteklemeyen tarayıcıda direkt geç
    if (!document.startViewTransition) {
      setCurrent(id);
      return;
    }

    setBusy(true);
    const transition = document.startViewTransition(() => {
      // DOM'un yeni hali ekran görüntüsü alınmadan önce hazır olmalı
      flushSync(() => setCurrent(id));
    });
    transition.ready.then(pageAnimation);
    transition.finished.finally(() => setBusy(false));
  }

  return (
    <section className="page-transition">
      <div className="pt-stage">
        <div className="pt-page" style={{ backgroundImage: `url(${page.image})` }}>
          <nav className="pt-nav">
            <span className="pt-logo">shi.</span>
            <ul>
              {pages.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    className={p.id === current ? "is-active" : undefined}
                    onClick={() => navigate(p.id)}
                  >
                    {p.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="pt-content">
            <h1>{page.title}</h1>
            <p>{page.text}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

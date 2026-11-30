import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { categories, tutorials, type Tutorial } from "./data";

function Card({ t }: { t: Tutorial }) {
  return (
    <a href={`#/${t.slug}`} className="blog-reveal group block">
      <div
        className="relative aspect-[4/3] overflow-hidden rounded-xl"
        style={{
          background: `linear-gradient(135deg, hsl(${t.hue} 80% 55%), hsl(${(t.hue + 60) % 360} 80% 25%))`,
        }}
      >
        <div className="absolute inset-0 scale-100 transition-transform duration-500 group-hover:scale-110"
          style={{ background: `radial-gradient(circle at 70% 30%, hsl(${t.hue} 100% 80% / .5), transparent 60%)` }} />
        {t.isNew && (
          <span className="absolute top-3 left-3 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-black">New</span>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs text-neutral-400">
        <span>{t.date}</span>
        <span className="rounded bg-white/10 px-1.5 py-0.5 text-neutral-200">{t.category}</span>
      </div>
      <h3 className="mt-1 text-lg font-semibold text-white">{t.title}</h3>
      <p className="mt-1 text-sm text-neutral-400">{t.description}</p>
    </a>
  );
}

export default function Blog() {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState("All");

  const list = active === "All" ? tutorials : tutorials.filter((t) => t.category === active);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".blog-hero > *", { y: 40, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out" });
      gsap.from(".blog-reveal", { y: 30, opacity: 0, stagger: 0.06, duration: 0.6, ease: "power2.out", delay: 0.3 });
    }, root);
    return () => ctx.revert();
  }, [active]);

  return (
    <div ref={root} className="min-h-screen bg-[#0b0b0f] text-white" style={{ fontFamily: "Inter, sans-serif" }}>
      <section className="blog-hero mx-auto max-w-6xl px-6 py-20">
        <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">Welcome to my blog!</h1>
        <p className="mt-4 max-w-xl text-lg text-neutral-400">
          I'm Muxammed and here I document my latest explorations.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6">
        <div className="mb-8 flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setActive(c)}
              className={`rounded-full px-4 py-1.5 text-sm transition ${
                active === c ? "bg-white text-black" : "bg-white/10 text-neutral-300 hover:bg-white/20"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => (
            <Card key={t.slug} t={t} />
          ))}
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-6xl px-6">
        <div className="rounded-2xl bg-white/5 p-10">
          <h2 className="text-2xl font-semibold">Subscribe to the newsletter</h2>
          <p className="mt-2 text-neutral-400">Get notified about new tutorials.</p>
          <form onSubmit={(e) => e.preventDefault()} className="mt-6 flex max-w-md gap-2">
            <input type="email" placeholder="you@email.com" className="flex-1 rounded-lg bg-white/10 px-4 py-2 outline-none placeholder:text-neutral-500" />
            <button className="rounded-lg bg-white px-4 py-2 font-medium text-black">Subscribe</button>
          </form>
        </div>
      </section>

      <footer className="mx-auto mt-24 max-w-6xl border-t border-white/10 px-6 py-8 text-sm text-neutral-500">
        © 2026 · Inspired by blog.olivierlarose.com
      </footer>
    </div>
  );
}

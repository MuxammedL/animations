import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { categories, tutorials, type Tutorial } from "./data";
import { isImplemented } from "../../registry";
import { toggleFavorite, useFavorites } from "../../favorites";
import { LockIcon, StarIcon } from "../Icons";

function Card({ t }: { t: Tutorial }) {
  const ready = isImplemented(t.slug);
  const favorites = useFavorites();
  const fav = favorites.includes(t.slug);

  const body = (
    <>
      <div
        className={`relative aspect-4/3 overflow-hidden rounded-xl ${ready ? "" : "grayscale"}`}
        style={{
          background: `linear-gradient(135deg, hsl(${t.hue} 80% 55%), hsl(${(t.hue + 60) % 360} 80% 25%))`,
        }}
      >
        <div
          className={`absolute inset-0 scale-100 transition-transform duration-500 ${ready ? "group-hover:scale-110" : ""}`}
          style={{ background: `radial-gradient(circle at 70% 30%, hsl(${t.hue} 100% 80% / .5), transparent 60%)` }}
        />
        {ready && t.isNew && (
          <span className="absolute top-3 left-3 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-black">New</span>
        )}
        {ready ? (
          <button
            onClick={(e) => {
              e.preventDefault();
              toggleFavorite(t.slug);
            }}
            aria-label={fav ? "Remove from favorites" : "Add to favorites"}
            aria-pressed={fav}
            className={`absolute top-3 right-3 cursor-pointer rounded-full bg-black/50 p-2 backdrop-blur transition hover:bg-black/70 ${
              fav ? "text-amber-400" : "text-white"
            }`}
          >
            <StarIcon filled={fav} />
          </button>
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-black/55 text-white">
            <span className="flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-sm">
              <LockIcon className="h-4 w-4" /> Coming soon
            </span>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs text-neutral-400">
        <span>{t.date}</span>
        <span className="rounded bg-white/10 px-1.5 py-0.5 text-neutral-200">{t.category}</span>
        {t.source && <span className="truncate">Ref: {t.source.name}</span>}
      </div>
      <h3 className={`mt-1 text-lg font-semibold ${ready ? "text-white" : "text-neutral-500"}`}>{t.title}</h3>
      <p className="mt-1 text-sm text-neutral-400">{t.description}</p>
    </>
  );

  return ready ? (
    <a href={`#/${t.slug}`} className="blog-reveal group block cursor-pointer">
      {body}
    </a>
  ) : (
    <div aria-disabled="true" title="Coming soon" className="blog-reveal block cursor-not-allowed">
      {body}
    </div>
  );
}

export default function Blog() {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState("All");
  const favorites = useFavorites();

  const list =
    active === "All"
      ? tutorials
      : active === "Favorites"
        ? tutorials.filter((t) => favorites.includes(t.slug))
        : tutorials.filter((t) => t.category === active);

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
          Art of Code: here we document our latest explorations.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6">
        <div className="mb-8 flex flex-wrap gap-2">
          {[...categories, "Favorites"].map((c) => (
            <button
              key={c}
              onClick={() => setActive(c)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-sm transition ${
                active === c ? "bg-white text-black" : "bg-white/10 text-neutral-300 hover:bg-white/20"
              }`}
            >
              {c === "Favorites" ? `★ Favorites (${favorites.length})` : c}
            </button>
          ))}
        </div>
        {list.length === 0 && (
          <p className="py-16 text-center text-neutral-500">No favorites yet. Click the star on an animation to add it.</p>
        )}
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
            <button className="cursor-pointer rounded-lg bg-white px-4 py-2 font-medium text-black">Subscribe</button>
          </form>
        </div>
      </section>

      <footer className="mx-auto mt-24 max-w-6xl border-t border-white/10 px-6 py-8 text-sm text-neutral-500">
        © 2026 · Inspired by blog.olivierlarose.com
      </footer>
    </div>
  );
}

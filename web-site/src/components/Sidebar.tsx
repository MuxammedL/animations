import { useEffect, useRef, useState } from "react";
import { groups, isLatest, tutorials, type Tutorial } from "./Blog/data";
import { LOGO_PATHS, LOGO_VIEWBOX } from "./LandingReveal/logoPaths";
import { isImplemented } from "../registry";
import { toggleFavorite, useFavorites } from "../favorites";
import { LockIcon, StarIcon } from "./Icons";

// Hazır olanlar üstte, kilitliler altta (kendi aralarında sıra korunur)
const readyFirst = (items: Tutorial[]) =>
  [...items].sort((a, b) => Number(isImplemented(b.slug)) - Number(isImplemented(a.slug)));

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-white/40";

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 ease-out ${open ? "rotate-90" : ""}`}
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function Item({
  item,
  active,
  fav,
  hidden = false,
  subtitle,
  onNavigate,
}: {
  item: Tutorial;
  active: boolean;
  fav: boolean;
  hidden?: boolean;
  subtitle?: string;
  onNavigate: () => void;
}) {
  const tab = hidden ? -1 : 0;

  if (!isImplemented(item.slug)) {
    return (
      <div
        aria-disabled="true"
        title="Coming soon"
        className="flex h-8 cursor-not-allowed items-center justify-between gap-2 pr-2.5 pl-3 text-neutral-600"
      >
        <span className="truncate">
          {item.title}
          {subtitle && <span className="ml-1.5 text-xs text-neutral-700">{subtitle}</span>}
        </span>
        <LockIcon className="h-3 w-3 shrink-0" />
      </div>
    );
  }

  return (
    <div
      className={`group relative flex items-center rounded-md transition-colors ${
        active ? "bg-white/[0.08] text-white" : "text-neutral-300 hover:bg-white/5 hover:text-white"
      }`}
    >
      {/* Aktif sayfa göstergesi */}
      <span
        aria-hidden
        className={`absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-white transition-opacity ${
          active ? "opacity-100" : "opacity-0"
        }`}
      />
      <a
        href={`#/${item.slug}`}
        onClick={onNavigate}
        tabIndex={tab}
        aria-current={active ? "page" : undefined}
        className={`flex h-8 min-w-0 flex-1 cursor-pointer items-center rounded-md pl-3 ${focusRing}`}
      >
        <span className="truncate">
          {item.title}
          {subtitle && <span className="ml-1.5 text-xs text-neutral-500">{subtitle}</span>}
        </span>
        {isLatest(item) && (
          <span className="mr-1 ml-2 shrink-0 rounded-full bg-blue-500 px-1.5 py-px text-[10px] leading-4 font-semibold text-white uppercase">
            New
          </span>
        )}
      </a>
      <button
        onClick={() => toggleFavorite(item.slug)}
        tabIndex={tab}
        aria-label={fav ? `Remove ${item.title} from favorites` : `Add ${item.title} to favorites`}
        aria-pressed={fav}
        className={`mr-1 cursor-pointer rounded p-1 transition ${focusRing} ${
          fav
            ? "text-amber-400"
            : "text-neutral-600 hover:text-amber-300 focus-visible:opacity-100 max-md:opacity-100 md:opacity-0 md:group-hover:opacity-100"
        }`}
      >
        <StarIcon filled={fav} className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export default function Sidebar({ slug }: { slug: string }) {
  const activeGroup = groups.find((g) => g.items.some((i) => i.slug === slug))?.name;
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const favorites = useFavorites();

  const favItems = tutorials.filter((t) => favorites.includes(t.slug));
  const allGroups = favItems.length ? [{ name: "Favorites", items: favItems }, ...groups] : groups;
  const readyTotal = tutorials.filter((t) => isImplemented(t.slug)).length;

  const q = query.trim().toLowerCase();
  const results = q
    ? readyFirst(
        tutorials.filter((t) => t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)),
      )
    : [];

  const closeMobile = () => setMobile(false);

  // "/" arama kutusuna odaklanır, Esc mobil menüyü kapatır
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable]");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        setMobile(true);
        searchRef.current?.focus();
      } else if (e.key === "Escape") {
        setMobile(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      {/* Mobil menü düğmesi */}
      <button
        onClick={() => setMobile((v) => !v)}
        aria-label={mobile ? "Close menu" : "Open menu"}
        aria-expanded={mobile}
        className={`fixed top-3 left-3 z-60 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-white/10 bg-black/70 text-white backdrop-blur md:hidden ${focusRing}`}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5">
          {mobile ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {/* Mobilde menü açıkken arka plan: tıklayınca kapanır */}
      <div
        onClick={closeMobile}
        aria-hidden
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          mobile ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/10 bg-[#0b0b0f] text-sm text-neutral-300 transition-transform duration-300 ease-out md:translate-x-0 ${
          mobile ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sabit üst kısım: logo + arama (liste kayarken yerinde kalır) */}
        <div className="shrink-0 px-4 pt-5 pb-3 max-md:pt-16">
          <a href="#/" onClick={closeMobile} aria-label="Art of Code — all animations" className={`mb-5 block rounded ${focusRing}`}>
            <svg viewBox={LOGO_VIEWBOX} fill="none" xmlns="http://www.w3.org/2000/svg" className="h-auto w-full">
              {LOGO_PATHS.map((d, i) => (
                <path key={i} d={d} fill="white" />
              ))}
            </svg>
          </a>

          <label className="relative block">
            <span className="sr-only">Search animations</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-neutral-500"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  if (query) setQuery("");
                  else e.currentTarget.blur();
                }
              }}
              placeholder="Search"
              className="h-9 w-full rounded-md border border-white/10 bg-white/[0.04] pr-8 pl-8 text-neutral-200 placeholder:text-neutral-500 outline-none transition-colors focus:border-white/25 focus:bg-white/[0.06] [&::-webkit-search-cancel-button]:hidden"
            />
            {!query && (
              <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-white/10 px-1.5 font-sans text-[11px] text-neutral-500 max-md:hidden">
                /
              </kbd>
            )}
            {query && (
              <button
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
                className={`absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer rounded p-1 text-neutral-500 hover:text-white ${focusRing}`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="h-3.5 w-3.5">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            )}
          </label>
        </div>

        {/* Kayan liste */}
        <nav data-lenis-prevent aria-label="Animations" className="sidebar-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          {q ? (
            results.length ? (
              <ul className="space-y-px">
                {results.map((t) => (
                  <li key={t.slug}>
                    <Item
                      item={t}
                      active={t.slug === slug}
                      fav={favorites.includes(t.slug)}
                      subtitle={t.category}
                      onNavigate={closeMobile}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-8 text-center text-neutral-500">No animations match “{query.trim()}”.</p>
            )
          ) : (
            allGroups.map((g) => {
              const isClosed = closed[g.name] ?? (g.name !== activeGroup && g.name !== "Favorites");
              const ready = g.items.filter((i) => isImplemented(i.slug)).length;
              const items = readyFirst(g.items);
              return (
                <div key={g.name} className="border-t border-white/[0.06] pt-2 pb-1 first:border-t-0 first:pt-0">
                  <button
                    onClick={() => setClosed((c) => ({ ...c, [g.name]: !isClosed }))}
                    aria-expanded={!isClosed}
                    className={`flex h-9 w-full cursor-pointer items-center gap-2 rounded-md px-3 text-[13px] font-bold tracking-wide text-neutral-100 uppercase transition-colors hover:bg-white/5 hover:text-white ${focusRing}`}
                  >
                    {g.name === "Favorites" && <StarIcon filled className="h-3.5 w-3.5 text-amber-400" />}
                    <span className="flex-1 text-left">{g.name}</span>
                    <span
                      className="rounded-full bg-white/[0.08] px-1.5 py-px text-[11px] font-medium tracking-normal text-neutral-400 tabular-nums normal-case"
                      title={g.name === "Favorites" ? undefined : `${ready} of ${g.items.length} available`}
                    >
                      {g.name === "Favorites" ? g.items.length : `${ready}/${g.items.length}`}
                    </span>
                    <Chevron open={!isClosed} />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isClosed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
                    }`}
                  >
                    <ul className="space-y-px overflow-hidden pt-0.5 pb-2">
                      {items.map((i, idx) => (
                        <li
                          key={i.slug}
                          className={`transition-all duration-300 ease-out ${
                            isClosed ? "-translate-x-2 opacity-0" : "translate-x-0 opacity-100"
                          }`}
                          style={{ transitionDelay: isClosed ? "0ms" : `${idx * 30}ms` }}
                        >
                          <Item
                            item={i}
                            active={i.slug === slug}
                            fav={favorites.includes(i.slug)}
                            hidden={isClosed}
                            onNavigate={closeMobile}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })
          )}
        </nav>

        <div className="shrink-0 border-t border-white/10 px-6 py-3 text-xs text-neutral-500">
          {readyTotal} of {tutorials.length} animations available
        </div>
      </aside>
    </>
  );
}

import { useState } from "react";
import { groups, tutorials } from "./Blog/data";
import { LOGO_PATHS, LOGO_VIEWBOX } from "./LandingReveal/logoPaths";
import { isImplemented } from "../registry";
import { toggleFavorite, useFavorites } from "../favorites";
import { LockIcon, StarIcon } from "./Icons";

export default function Sidebar({ slug }: { slug: string }) {
  const activeGroup = groups.find((g) => g.items.some((i) => i.slug === slug))?.name;
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [mobile, setMobile] = useState(false);
  const favorites = useFavorites();
  const favItems = tutorials.filter((t) => favorites.includes(t.slug));
  const allGroups = favItems.length ? [{ name: "Favorites", items: favItems }, ...groups] : groups;

  return (
    <>
      <button
        onClick={() => setMobile((v) => !v)}
        className="fixed top-3 left-3 z-60 cursor-pointer rounded-full bg-black/70 px-3 py-1 text-xs text-white backdrop-blur md:hidden"
      >
        {mobile ? "Close" : "Menu"}
      </button>
      <aside
        data-lenis-prevent
        className={`fixed inset-y-0 left-0 z-50 w-64 overflow-y-auto border-r border-white/10 bg-[#0b0b0f] px-4 py-5 text-base text-neutral-300 transition-transform duration-300 ease-out md:translate-x-0 ${
          mobile ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <a href="#/" aria-label="Art of Code" className="mb-6 block cursor-pointer">
          <svg viewBox={LOGO_VIEWBOX} fill="none" xmlns="http://www.w3.org/2000/svg" className="h-auto w-full">
            {LOGO_PATHS.map((d, i) => (
              <path key={i} d={d} fill="white" />
            ))}
          </svg>
        </a>
        {allGroups.map((g) => {
          const isClosed = closed[g.name] ?? (g.name !== activeGroup && g.name !== "Favorites");
          return (
            <div key={g.name} className="mb-2">
              <button
                onClick={() => setClosed((c) => ({ ...c, [g.name]: !isClosed }))}
                className="flex w-full cursor-pointer items-center justify-between rounded px-2 py-1.5 text-sm font-semibold tracking-wide text-neutral-500 uppercase hover:text-white"
              >
                <span>
                  {g.name === "Favorites" && <span className="mr-1 text-amber-400">★</span>}
                  {g.name} <span className="font-normal">({g.items.length})</span>
                </span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-out ${isClosed ? "" : "rotate-90"}`}
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                  isClosed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
                }`}
              >
                <ul className="mt-1 overflow-hidden">
                  {g.items.map((i, idx) => {
                    const ready = isImplemented(i.slug);
                    const fav = favorites.includes(i.slug);
                    return (
                      <li
                        key={i.slug}
                        className={`transition-all duration-300 ease-out ${
                          isClosed ? "-translate-x-2 opacity-0" : "translate-x-0 opacity-100"
                        }`}
                        style={{ transitionDelay: isClosed ? "0ms" : `${idx * 40}ms` }}
                      >
                        {ready ? (
                          <div
                            className={`group flex items-center rounded transition-colors hover:bg-white/10 ${
                              i.slug === slug ? "bg-white/10 text-white" : ""
                            }`}
                          >
                            <a
                              href={`#/${i.slug}`}
                              onClick={() => setMobile(false)}
                              tabIndex={isClosed ? -1 : 0}
                              className="block flex-1 cursor-pointer px-2 py-1.5"
                            >
                              {i.title}
                            </a>
                            <button
                              onClick={() => toggleFavorite(i.slug)}
                              tabIndex={isClosed ? -1 : 0}
                              aria-label={fav ? "Remove from favorites" : "Add to favorites"}
                              aria-pressed={fav}
                              className={`mr-1 cursor-pointer rounded p-1 transition ${
                                fav
                                  ? "text-amber-400"
                                  : "text-neutral-600 hover:text-amber-300 focus:opacity-100 max-md:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                              }`}
                            >
                              <StarIcon filled={fav} />
                            </button>
                          </div>
                        ) : (
                          <div
                            aria-disabled="true"
                            title="Coming soon"
                            className="flex cursor-not-allowed items-center justify-between px-2 py-1.5 text-neutral-600"
                          >
                            {i.title}
                            <LockIcon />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          );
        })}
      </aside>
    </>
  );
}

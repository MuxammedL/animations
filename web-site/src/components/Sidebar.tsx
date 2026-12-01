import { useState } from "react";
import { groups } from "./Blog/data";
import { LOGO_PATHS, LOGO_VIEWBOX } from "./LandingReveal/logoPaths";

export default function Sidebar({ slug }: { slug: string }) {
  const activeGroup = groups.find((g) => g.items.some((i) => i.slug === slug))?.name;
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [mobile, setMobile] = useState(false);

  return (
    <>
      <button
        onClick={() => setMobile((v) => !v)}
        className="fixed top-3 left-3 z-[60] rounded-full bg-black/70 px-3 py-1 text-xs text-white backdrop-blur md:hidden"
      >
        {mobile ? "Close" : "Menu"}
      </button>
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 overflow-y-auto border-r border-white/10 bg-[#0b0b0f] px-4 py-5 text-base text-neutral-300 transition-transform duration-300 ease-out md:translate-x-0 ${
          mobile ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <a href="#/" aria-label="Art of Code" className="mb-6 block">
          <svg viewBox={LOGO_VIEWBOX} fill="none" xmlns="http://www.w3.org/2000/svg" className="h-auto w-full">
            {LOGO_PATHS.map((d, i) => (
              <path key={i} d={d} fill="white" />
            ))}
          </svg>
        </a>
        {groups.map((g) => {
          const isClosed = closed[g.name] ?? g.name !== activeGroup;
          return (
            <div key={g.name} className="mb-2">
              <button
                onClick={() => setClosed((c) => ({ ...c, [g.name]: !isClosed }))}
                className="flex w-full items-center justify-between rounded px-2 py-1.5 text-sm font-semibold tracking-wide text-neutral-500 uppercase hover:text-white"
              >
                <span>{g.name} <span className="font-normal">({g.items.length})</span></span>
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
                  {g.items.map((i, idx) => (
                    <li
                      key={i.slug}
                      className={`transition-all duration-300 ease-out ${
                        isClosed ? "-translate-x-2 opacity-0" : "translate-x-0 opacity-100"
                      }`}
                      style={{ transitionDelay: isClosed ? "0ms" : `${idx * 40}ms` }}
                    >
                      <a
                        href={`#/${i.slug}`}
                        onClick={() => setMobile(false)}
                        tabIndex={isClosed ? -1 : 0}
                        className={`block rounded px-2 py-1.5 transition-colors hover:bg-white/10 ${i.slug === slug ? "bg-white/10 text-white" : ""}`}
                      >
                        {i.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </aside>
    </>
  );
}

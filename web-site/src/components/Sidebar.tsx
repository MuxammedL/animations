import { useState } from "react";
import { groups } from "./Blog/data";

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
        className={`fixed inset-y-0 left-0 z-50 w-64 overflow-y-auto border-r border-white/10 bg-[#0b0b0f] px-4 py-5 text-base text-neutral-300 transition-transform md:translate-x-0 ${
          mobile ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <a href="#/" className="mb-6 flex items-center gap-2 font-semibold text-white">
          <span className="h-6 w-6 rounded-full bg-gradient-to-br from-fuchsia-500 via-indigo-500 to-cyan-400" />
          Animations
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
                <span className={`transition-transform ${isClosed ? "" : "rotate-90"}`}>›</span>
              </button>
              {!isClosed && (
                <ul className="mt-1">
                  {g.items.map((i) => (
                    <li key={i.slug}>
                      <a
                        href={`#/${i.slug}`}
                        onClick={() => setMobile(false)}
                        className={`block rounded px-2 py-1.5 hover:bg-white/10 ${i.slug === slug ? "bg-white/10 text-white" : ""}`}
                      >
                        {i.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </aside>
    </>
  );
}

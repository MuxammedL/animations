import { useEffect, useState } from "react";
import LandingReveal from "./components/LandingReveal/LandingReveal";
import LensSlider from "./components/LensSlider/LensSlider";

const pages = [
  { path: "#/", label: "Landing", Component: LandingReveal },
  { path: "#/lens", label: "Lens", Component: LensSlider },
];

function currentPath() {
  return window.location.hash || "#/";
}

function App() {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const onChange = () => setPath(currentPath());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const page = pages.find((p) => p.path === path) ?? pages[0];

  return (
    <>
      {/* key: sayfa değişince bileşen tamamen yeniden kurulur (efektler temizlenir) */}
      <page.Component key={page.path} />

      <nav className="fixed top-3 left-1/2 z-50 flex -translate-x-1/2 gap-1 rounded-full bg-black/60 p-1 text-xs text-white backdrop-blur">
        {pages.map((p) => (
          <a
            key={p.path}
            href={p.path}
            className={`rounded-full px-3 py-1 ${
              p.path === page.path ? "bg-white text-black" : "hover:bg-white/20"
            }`}
          >
            {p.label}
          </a>
        ))}
      </nav>
    </>
  );
}

export default App;

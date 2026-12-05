import { useEffect, useState } from "react";
import Blog from "./components/Blog/Blog";
import { tutorials } from "./components/Blog/data";
import Sidebar from "./components/Sidebar";
import { lenis } from "./lenis";
import { implemented } from "./registry";

function currentSlug() {
  return window.location.hash.replace(/^#\/?/, "");
}

function App() {
  const [slug, setSlug] = useState(currentSlug);

  useEffect(() => {
    const onChange = () => {
      // Yeni sayfa en üstten başlasın (Lenis ve tarayıcı scroll'u sıfırlanır)
      lenis.scrollTo(0, { immediate: true, force: true });
      setSlug(currentSlug());
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const tutorial = tutorials.find((t) => t.slug === slug);
  const Impl = implemented[slug];

  let content;
  if (!tutorial) content = <Blog />;
  else if (Impl) content = <Impl />;
  else
    content = (
      <div className="grid min-h-screen place-items-center bg-[#0b0b0f] px-6 text-center text-white">
        <div>
          <p className="text-sm text-neutral-500">{tutorial.category}</p>
          <h1 className="mt-2 text-4xl font-bold">{tutorial.title}</h1>
          <p className="mt-3 text-neutral-400">{tutorial.description}</p>
          <p className="mt-8 text-xs text-neutral-600">Coming soon</p>
        </div>
      </div>
    );

  return (
    <div className="md:pl-64">
      <Sidebar slug={tutorial ? slug : ""} />
      {/* key: sayfa değişince bileşen yeniden kurulur (efektler temizlenir) */}
      <div key={slug}>{content}</div>
      {Impl && tutorial?.source && (
        // Referans: demo sayfasının sağ alt köşesinde küçük etiket
        <a
          href={tutorial.source.url}
          target="_blank"
          rel="noreferrer"
          className={`fixed right-3 bottom-3 z-[60] rounded-full bg-black/70 px-3 py-1 text-[11px] text-white/80 backdrop-blur transition hover:text-white ${tutorial.source.url ? "" : "pointer-events-none"}`}
        >
          Ref: {tutorial.source.name}
          {tutorial.source.url && " ↗"}
        </a>
      )}
    </div>
  );
}

export default App;

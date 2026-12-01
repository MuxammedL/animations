import { useEffect, useState, type ComponentType } from "react";
import Blog from "./components/Blog/Blog";
import { tutorials } from "./components/Blog/data";
import LandingReveal from "./components/LandingReveal/LandingReveal";
import LensSlider from "./components/LensSlider/LensSlider";
import ParticleLogo from "./components/ParticleLogo/ParticleLogo";
import TextReveal from "./components/TextReveal/TextReveal";
import ElasticLine from "./components/ElasticLine/ElasticLine";
import FillButton from "./components/FillButton/FillButton";
import FollowerCursor from "./components/FollowerCursor/FollowerCursor";
import ScrollLetters from "./components/ScrollLetters/ScrollLetters";
import Sidebar from "./components/Sidebar";

// Gerçekten yazılmış animasyonlar. Yenisini yazınca buraya slug ile ekle.
const implemented: Record<string, ComponentType> = {
  "landing-reveal": LandingReveal,
  "lens-slider": LensSlider,
  "particle-logo": ParticleLogo,
  "text-line-reveal": TextReveal,
  "elastic-line": ElasticLine,
  "fill-button": FillButton,
  "scroll-letters": ScrollLetters,
  "follower-cursor": FollowerCursor,
};

function currentSlug() {
  return window.location.hash.replace(/^#\/?/, "");
}

function App() {
  const [slug, setSlug] = useState(currentSlug);

  useEffect(() => {
    const onChange = () => setSlug(currentSlug());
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
    </div>
  );
}

export default App;

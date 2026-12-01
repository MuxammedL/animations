import { useEffect } from "react";
import gsap from "gsap";
import MouseFollower from "mouse-follower";
import "mouse-follower/dist/mouse-follower.min.css";

MouseFollower.registerGSAP(gsap);

export default function FollowerCursor() {
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const cursor = new MouseFollower();
    return () => cursor.destroy();
  }, []);

  return (
    <div className="min-h-screen bg-[#0b0b0f] px-6 py-24 text-white" style={{ fontFamily: "Inter, sans-serif" }}>
      <div className="mx-auto max-w-5xl">
        <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">Follower cursor</h1>
        <p className="mt-4 text-neutral-400">A smooth cursor that reacts to what it hovers.</p>
        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          {[270, 190, 20].map((h) => (
            <div
              key={h}
              data-cursor-text="Explore"
              className="aspect-[4/5] rounded-xl"
              style={{ background: `linear-gradient(135deg, hsl(${h} 70% 50%), hsl(${h + 40} 60% 15%))` }}
            />
          ))}
        </div>
        <div className="mt-12 flex gap-4">
          <button className="rounded border border-white/40 px-6 py-3">Pointer state</button>
          <button className="rounded border border-white/40 px-6 py-3" data-cursor-stick>Sticky</button>
        </div>
      </div>
    </div>
  );
}

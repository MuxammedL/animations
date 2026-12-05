/*
 * Circle Pets
 * Referans: chande-koi.js. Üç dairenin çekirdeğinde saklı 3D canlılar: imleci bir çekirdeğin
 * ortasına getirince canlı yavaşça belirir: kelebek 8 çizerek uçar, koi daire çizerek yüzer,
 * kurbağa oturup zıplar. Canlılar prosedural çizilir; mantık: ./pets.ts
 */
import { useEffect, useRef } from "react";
import { mountPets } from "./pets";
import "./CirclePets.css";

const CIRCLES = [
  { pet: "butterfly", label: "Fly", img: "/photos/photo2.jpg" },
  { pet: "koi", label: "Swim", img: "/photos/photo4.jpg" },
  { pet: "frog", label: "Hop", img: "/photos/photo1.jpg" },
];

export default function CirclePets() {
  const sectionRef = useRef<HTMLElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      mountPets(sectionRef.current!, (x, y, on) => {
        const d = dotRef.current!;
        const r = sectionRef.current!.getBoundingClientRect();
        d.style.opacity = on ? "1" : "0";
        if (on) d.style.transform = `translate(${x - r.left}px, ${y - r.top}px)`;
      }),
    [],
  );

  return (
    <main className="circle-pets">
      <section className="circle-pets__section" ref={sectionRef}>
        <h2>
          Something
          <br />
          lives here
        </h2>
        <div className="circle-pets__row">
          {CIRCLES.map((c) => (
            <figure key={c.pet} className="circle-pets__circle" data-pet={c.pet}>
              <span className="circle-pets__ring" />
              <img className="circle-pets__core" src={c.img} alt="" />
              <figcaption>{c.label}</figcaption>
            </figure>
          ))}
        </div>
        <p>Hold the cursor over the center of a circle.</p>
        <div className="circle-pets__dot" ref={dotRef} aria-hidden="true" />
      </section>
    </main>
  );
}

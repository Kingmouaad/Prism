"use client";

import { useRef } from "react";
import { LENSES, type Lens } from "@/lib/contract";
import { gsap, useGSAP, MOTION } from "./ui";

// [x%, y%, lens, label, parent index]
const STARS: [number, number, Lens, string, number][] = [
  [50, 5, "direct", "Should I leave my job?", -1],
  [16, 30, "skeptic", "Who asked for it?", 0],
  [40, 38, "builder", "Eight week plan", 0],
  [64, 27, "poet", "Find your root", 0],
  [85, 39, "teacher", "What is runway?", 0],
  [14, 59, "skeptic", "What if nobody pays?", 1],
  [33, 74, "builder", "Week one", 2],
  [55, 61, "teacher", "Price a first version", 2],
  [80, 67, "poet", "Say it as a story", 4],
  [23, 90, "converge", "Ten people to call", 6],
  [68, 89, "direct", "Draft the message", 7],
];
// sparse background stars, fixed so server and client agree
const DUST = Array.from({ length: 60 }, (_, i) => [(i * 61.8) % 100, (i * 37.3 + i * i * 1.7) % 100]);

export default function Constellation() {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION, () => {
      const q = gsap.utils.selector(root);
      const tl = gsap.timeline({
        scrollTrigger: { trigger: q("[data-map]")[0], start: "top 75%", end: "bottom 85%", scrub: 0.5 },
      });
      STARS.forEach(([, , , , parent], i) => {
        const at = i * 0.35;
        if (parent >= 0) tl.fromTo(q(`[data-edge="${i}"]`), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: "none" }, at - 0.3);
        tl.fromTo(q(`[data-star="${i}"]`), { autoAlpha: 0, scale: 0 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: "back.out(3)" }, at);
      });
    });
  }, { scope: root });

  return (
    <section ref={root} className="relative px-5 py-28 md:px-12 md:py-44">
      <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-mute">02 / Constellation</p>
      <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-end">
        <h2 data-split className="font-display text-6xl leading-[0.95] md:text-[9vw]">Every answer is a door.</h2>
        <p data-fade className="max-w-sm leading-relaxed text-mute">
          Fork from any reply and follow it somewhere new. The conversation grows as a tree, and you can see it as a star map and jump back to any point.
        </p>
      </div>

      <div data-map role="img" aria-label="Example star map: one question branching into replies and follow-ups" className="relative mx-auto mt-16 aspect-[3/5] w-full max-w-6xl md:mt-24 md:aspect-[16/10]">
        <svg className="absolute inset-0 size-full overflow-visible" aria-hidden>
          {DUST.map(([x, y], i) => (
            <circle key={i} cx={`${x}%`} cy={`${y}%`} r={i % 7 === 0 ? 1.4 : 0.7} fill="#f3f0e8" opacity="0.35" />
          ))}
          {STARS.map(([x, y, lens, , p], i) =>
            p < 0 ? null : (
              <line key={i} data-edge={i} x1={`${STARS[p][0]}%`} y1={`${STARS[p][1]}%`} x2={`${x}%`} y2={`${y}%`} stroke={LENSES[lens].color} strokeOpacity="0.6" pathLength={1} strokeDasharray="1" />
            ),
          )}
        </svg>
        {STARS.map(([x, y, lens, label], i) => (
          <div key={i} className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
            <div data-star={i} className="group relative">
              <span className="absolute -left-2 -top-2 size-4 rounded-full transition-transform group-hover:scale-[1.8]" style={{ background: LENSES[lens].color, boxShadow: `0 0 28px 6px ${LENSES[lens].color}66` }} />
              <span className="absolute left-0 top-4 w-28 -translate-x-1/2 text-center md:w-52">
                <span className="block font-mono text-[9px] uppercase tracking-[0.2em]" style={{ color: LENSES[lens].color }}>{i ? LENSES[lens].name : "You"}</span>
                <span className="block font-display text-base leading-tight md:text-2xl">{label}</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

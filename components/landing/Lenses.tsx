"use client";

import { useRef, type CSSProperties } from "react";
import { LENSES, REFRACT } from "@/lib/contract";
import { gsap, useGSAP, MOTION } from "./ui";

const LINES = {
  skeptic: "Before you commit, it asks what breaks. Premises get poked, risks get named.",
  builder: "Less theory, more Monday morning. You leave with steps you can start today.",
  poet: "The angle you would not have reached by yourself, with one useful point inside it.",
  teacher: "From the ground up, with a small example, until it actually clicks.",
} as const;

/** Drawn emblem under the art, so a panel still looks finished if the image is missing. */
function Emblem({ i, color }: { i: number; color: string }) {
  return (
    <svg viewBox="0 0 200 200" className="absolute inset-0 size-full" fill="none" stroke={color} aria-hidden>
      {Array.from({ length: 9 }, (_, k) => {
        const r = 12 + k * 9;
        const o = 1 - k * 0.09;
        if (i === 0) return <path key={k} d={`M100 ${100 - r}L${100 + r} 100L100 ${100 + r}L${100 - r} 100Z`} opacity={o} transform={`rotate(${k * 5} 100 100)`} />;
        if (i === 1) return <rect key={k} x={100 - r * 0.8} y={100 - r * 0.8} width={r * 1.6} height={r * 1.6} opacity={o} transform={`rotate(${k * 10} 100 100)`} />;
        if (i === 2) return <ellipse key={k} cx="100" cy="100" rx={r} ry={r * 0.42} opacity={o} transform={`rotate(${k * 20} 100 100)`} />;
        return <circle key={k} cx="100" cy={190 - r} r={r} opacity={o} />;
      })}
    </svg>
  );
}

export default function Lenses() {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(`(min-width: 768px) and ${MOTION}`, () => {
      const q = gsap.utils.selector(root);
      const track = q("[data-track]")[0] as HTMLElement;
      const dist = () => track.scrollWidth - innerWidth;
      const slide = gsap.to(track, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.5, invalidateOnRefresh: true },
      });
      q("[data-art]").forEach((art) => {
        gsap.fromTo(art, { rotate: -14, scale: 0.82 }, { rotate: 8, scale: 1, ease: "none", scrollTrigger: { trigger: art, containerAnimation: slide, start: "left right", end: "right left", scrub: true } });
      });
    });
  }, { scope: root });

  return (
    <section ref={root} className="relative md:motion-safe:h-svh md:motion-safe:overflow-hidden">
      <div data-track className="flex flex-col md:h-full md:motion-safe:w-max md:motion-safe:flex-row md:motion-reduce:flex-col">
        <div className="flex shrink-0 flex-col justify-center px-5 py-24 md:w-[52vw] md:px-12 md:py-20">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-mute">04 / The lenses</p>
          <h2 data-split className="mt-6 font-display text-6xl leading-[0.95] md:text-[8vw]">Four ways of looking.</h2>
          <p data-fade className="mt-8 max-w-sm leading-relaxed text-mute">Each one answers in its own voice, at the same time. Then Converge weighs them up.</p>
        </div>
        {REFRACT.map((k, i) => {
          const l = LENSES[k];
          return (
            // on phones the panels pile up like cards; on desktop they ride the track
            <article
              key={k}
              className="sticky flex h-[78svh] min-h-[520px] shrink-0 flex-col justify-between overflow-hidden border-t bg-ink p-5 top-[var(--top)] md:relative md:top-0 md:h-full md:w-[68vw] md:min-h-0 md:border-l md:border-t-0 md:p-12"
              style={{ borderColor: l.color, "--top": `${16 + i * 3}svh` } as CSSProperties}
            >
              <div className="flex justify-between font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: l.color }}>
                <span>Lens 0{i + 1}</span>
                <span>{l.tagline}</span>
              </div>
              <div data-art className="relative [mask-image:radial-gradient(closest-side,#000_72%,transparent)] mx-auto aspect-square w-[min(68vw,36svh)] md:absolute md:right-[6%] md:top-[12%] md:w-[min(32vw,56svh)]">
                <Emblem i={i} color={l.color} />
                {/* empty alt: a missing file shows the emblem underneath, never a broken icon */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/art/${k}.webp`} alt="" width={1024} height={1024} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
              </div>
              <div className="relative">
                <h3 className="font-display text-[24vw] italic leading-[0.85] md:text-[min(17vw,30svh)]">{l.name}</h3>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-mute md:text-base">{LINES[k as keyof typeof LINES]}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

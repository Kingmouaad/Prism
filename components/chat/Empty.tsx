"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useRef } from "react";
import { LENSES, REFRACT } from "@/lib/contract";

gsap.registerPlugin(useGSAP, SplitText);

const STARTERS = [
  "Should I quit my job to start something?",
  "How do I actually learn a language in six months?",
  "Why is the sky dark at night?",
  "Is it better to be early or to be right?",
];

export default function Empty({ onAsk }: { onAsk: (question: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const split = SplitText.create("h1", { type: "words,chars" });
        gsap.from(split.chars, { yPercent: 40, rotate: 4, stagger: 0.025, duration: 0.8, ease: "power4.out" });
        gsap.from("[data-art]", { scale: 1.08, duration: 1.8, ease: "power2.out" });
        gsap.from("[data-starter]", { x: -24, opacity: 0, stagger: 0.09, delay: 0.5, duration: 0.6, ease: "power3.out" });
        gsap.from("[data-ray]", { scaleX: 0, transformOrigin: "left", stagger: 0.1, delay: 0.3, duration: 0.9, ease: "power3.inOut" });
        return () => split.revert();
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative flex min-h-full flex-col justify-end pb-6">
      <div aria-hidden className="beam pointer-events-none absolute inset-0" />
      <div data-art aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-2/3 [mask-image:radial-gradient(closest-side,black_30%,transparent)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/hero.webp" alt="" width={1280} height={720} fetchPriority="high" className="size-full object-cover opacity-60" />
      </div>
      <div className="relative">
        <h1 className="font-display text-5xl leading-[0.95] sm:text-7xl lg:text-8xl [@media(max-height:520px)]:text-4xl">
          One question,
          <br />
          <em>many minds.</em>
        </h1>
        <div aria-hidden className="my-5 flex max-w-md gap-px">
          {REFRACT.map((l) => (
            <span key={l} data-ray className="h-px flex-1" style={{ background: LENSES[l].color }} />
          ))}
        </div>
        <ul className="max-w-2xl divide-y divide-line border-y border-line">
          {STARTERS.map((q, i) => (
            <li key={q} data-starter>
              <button onClick={() => onAsk(q)} className="group flex w-full items-baseline gap-4 py-3 text-left">
                <span className="label text-mute">0{i + 1}</span>
                <span className="transition-transform duration-300 group-hover:translate-x-2 group-focus-visible:translate-x-2">{q}</span>
                <span aria-hidden className="ml-auto text-mute group-hover:text-paper">△</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

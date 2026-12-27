"use client";

import { useRef } from "react";
import { LENSES, REFRACT } from "@/lib/contract";
import { gsap, useGSAP, MOTION } from "./ui";

const QUESTION = "Should I leave my job to build my own thing?";
const ANSWERS = [
  "Which part do you want: the thing, or the leaving? If nobody has asked for it yet, your salary is still your cheapest investor.",
  "Keep the job for eight weeks. Ship the smallest version on weekends, show it to ten people, and set the number that lets you resign.",
  "A seed doesn’t quit the dark all at once. It sends a root down first. What is your root?",
  "Runway is savings divided by monthly costs. 12,000 saved and 2,000 a month is six months to find out if you are right.",
];
const CONVERGED = "Not yet. Build it beside the job for eight weeks. If ten people want it and you have six months of runway, hand in your notice.";
const X = [12.5, 37.5, 62.5, 87.5];

export default function RefractScene() {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION, () => {
      const q = gsap.utils.selector(root);
      const answers = q("[data-answer]");
      const box = q("[data-answers]")[0] as HTMLElement;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root.current, start: "top top", end: "+=300%", pin: true, scrub: 0.6, invalidateOnRefresh: true },
      });
      tl.fromTo(q("[data-char]"), { opacity: 0.1 }, { opacity: 1, stagger: 0.02, duration: 0.02 })
        .fromTo(q("[data-in]"), { scaleY: 0 }, { scaleY: 1, duration: 0.45 })
        .fromTo(q("[data-dot]"), { top: "0%", autoAlpha: 1 }, { top: "100%", duration: 0.45 }, "<")
        .set(q("[data-dot]"), { autoAlpha: 0 })
        .fromTo(q("[data-flash]"), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.2 })
        .fromTo(q("[data-fan]"), { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.5 })
        .fromTo(answers, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: 0.12, duration: 0.35, ease: "power2.out" }, "<0.25")
        .to({}, { duration: 0.9 })
        .to(answers, {
          x: (_, el: HTMLElement) => box.clientWidth / 2 - (el.offsetLeft + el.offsetWidth / 2),
          y: (_, el: HTMLElement) => box.clientHeight / 2 - (el.offsetTop + el.offsetHeight / 2),
          scale: 0.3,
          autoAlpha: 0,
          duration: 0.6,
          ease: "power2.in",
        })
        .to(q("[data-fan]"), { opacity: 0, duration: 0.4 }, "<")
        .fromTo(q("[data-merged]"), { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: "power2.out" })
        .to({}, { duration: 0.6 });
    });
  }, { scope: root });

  return (
    <section ref={root} aria-label="How a question refracts" className="relative flex flex-col bg-ink px-5 py-20 motion-safe:h-svh motion-safe:justify-center motion-safe:overflow-hidden motion-safe:py-6 md:px-12">
      <div className="flex justify-between font-mono text-[10px] uppercase tracking-[0.25em] text-mute">
        <span>01 / Refract</span>
        <span>An example exchange</span>
      </div>

      <p className="mx-auto mt-5 max-w-3xl text-center font-display text-[min(1.875rem,5svh)] leading-[1.05] md:text-[min(3.75rem,8svh)]">
        <span className="sr-only">{QUESTION}</span>
        <span aria-hidden>
          {QUESTION.split(" ").map((word, i) => (
            <span key={i} className="inline-block whitespace-pre">
              {[...word].map((c, j) => (
                <span key={j} data-char>{c}</span>
              ))}{" "}
            </span>
          ))}
        </span>
      </p>

      <div aria-hidden className="relative mx-auto mt-2 max-h-20 min-h-3 w-px flex-1 motion-reduce:hidden">
        <div data-in className="size-full origin-top bg-gradient-to-b from-transparent to-paper" />
        <div data-dot className="invisible absolute -left-1 -mt-1 size-[9px] rounded-full bg-paper shadow-[0_0_24px_6px_rgba(243,240,232,0.6)]" />
      </div>

      <div aria-hidden className="relative mx-auto aspect-[110/96] h-[min(4rem,9svh)] shrink-0 md:h-[min(6rem,12svh)]">
        <div data-flash className="absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(243,240,232,0.28),transparent_65%)]" />
        <svg viewBox="0 0 110 96" className="relative size-full">
          <path d="M55 2 108 94H2Z" fill="rgba(243,240,232,0.06)" stroke="#f3f0e8" strokeOpacity="0.7" />
        </svg>
      </div>

      <div className="relative flex shrink-0 flex-col motion-safe:min-h-[46svh]">
        <svg aria-hidden data-fan className="h-[min(2rem,5svh)] w-full shrink-0 md:h-[min(6rem,11svh)]">
          {REFRACT.map((k, i) => (
            <g key={k} stroke={LENSES[k].color}>
              <line x1="50%" y1="0" x2={`${X[i]}%`} y2="100%" strokeWidth="10" strokeOpacity="0.14" />
              <line x1="50%" y1="0" x2={`${X[i]}%`} y2="100%" strokeWidth="1.5" />
            </g>
          ))}
        </svg>
        <div data-answers className="relative grid grid-cols-2 content-start gap-x-4 gap-y-4 md:grid-cols-4 md:gap-x-8">
          {REFRACT.map((k, i) => (
            <article key={k} data-answer className="border-t pt-3" style={{ borderColor: LENSES[k].color }}>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: LENSES[k].color }}>{LENSES[k].name}</h3>
              <p className="mt-2 text-[min(0.75rem,1.9svh)] leading-snug text-paper/85 md:text-[min(1rem,2.7svh)] md:leading-relaxed">{ANSWERS[i]}</p>
            </article>
          ))}
        </div>
        <div data-merged className="pointer-events-none z-10 mt-10 flex flex-col items-center justify-center text-center motion-safe:absolute motion-safe:inset-0 motion-safe:mt-0">
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-violet">Converge</span>
          <span className="my-[min(1rem,2svh)] h-[min(2.5rem,5svh)] w-px shrink-0 bg-violet shadow-[0_0_16px_3px_rgba(181,123,255,0.6)]" />
          <p className="max-w-4xl font-display text-[min(1.875rem,4.6svh)] leading-[1.1] md:text-[min(3.75rem,7svh)]">{CONVERGED}</p>
        </div>
      </div>
    </section>
  );
}

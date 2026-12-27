"use client";

import Link from "next/link";
import { useRef } from "react";
import { LENSES, REFRACT } from "@/lib/contract";
import ClickSpark from "../bits/ClickSpark";
import Constellation from "./Constellation";
import CurvedLoop from "./CurvedLoop";
import Hero from "./Hero";
import Lenses from "./Lenses";
import RefractScene from "./RefractScene";
import Voice from "./Voice";
import { Cursor, Magnetic, MOTION, SplitText, gsap, useGSAP } from "./ui";
import "./landing.css";

const QUESTIONS = "Is it too late to start over? · What am I not seeing? · How do black holes bend time? · Should we move closer to family? · Why does this bug only happen on Fridays? ·";
const SPARKS = [...REFRACT, "converge" as const].map((k) => LENSES[k].color);

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION, () => {
      const q = gsap.utils.selector(root);
      // hero enters as the preloader lifts
      SplitText.create(q("[data-hero]"), {
        type: "lines",
        mask: "lines",
        linesClass: "pb-[0.22em] -mb-[0.22em]",
        autoSplit: true,
        onSplit: (s) => gsap.from(s.lines, { yPercent: 110, duration: 1.1, stagger: 0.12, delay: 0.5, ease: "expo.out" }),
      });
      q("[data-split]").forEach((el) => {
        SplitText.create(el, {
          type: "words,lines",
          mask: "lines",
          linesClass: "pb-[0.22em] -mb-[0.22em]",
          autoSplit: true,
          onSplit: (s) => gsap.from(s.words, { yPercent: 115, duration: 1, stagger: 0.07, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 85%" } }),
        });
      });
      q("[data-fade]").forEach((el) => {
        const hero = el.closest("header");
        gsap.from(el, { autoAlpha: 0, y: 24, duration: 0.9, delay: hero ? 0.8 : 0, scrollTrigger: hero ? undefined : { trigger: el, start: "top 90%" } });
      });
      gsap.fromTo(q("[data-ray]"), { scaleX: 0 }, { scaleX: 1, stagger: 0.05, ease: "none", scrollTrigger: { trigger: q("footer")[0], start: "top 80%", end: "center center", scrub: true } });
    });
  }, { scope: root });

  return (
    <div ref={root} className="overflow-x-clip">
      <ClickSpark sparkColor={SPARKS} sparkRadius={34} sparkCount={10}>
      <div aria-hidden className="pre pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center gap-5 bg-ink">
        <span className="font-display text-5xl italic">Prism</span>
        <span className="pre-line h-px w-48 bg-gradient-to-r from-paper via-amber to-violet" />
      </div>
      <Cursor />

      <nav className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-5 py-5 md:px-12">
        <span className="font-display text-3xl">Prism</span>
        <Link href="/pricing" className="ml-auto mr-6 pb-1 pt-2 font-mono text-[11px] uppercase tracking-[0.2em] text-mute hover:text-paper">
          Plans
        </Link>
        <Link href="/chat" className="border-b border-paper/40 pb-1 pt-2 font-mono text-[11px] uppercase tracking-[0.2em] hover:border-paper">
          Open the chat
        </Link>
      </nav>

      <main>
        <Hero />
        <RefractScene />
        <div aria-label="Things people might ask" role="region" className="overflow-hidden border-y border-line py-6">
          <div className="-mx-[75%] md:mx-0">
            <CurvedLoop marqueeText={QUESTIONS} shape="wave" curveAmount={90} speed={0.9} scrollBoost={0.6} fontSize={52} fontWeight={400} className="font-display italic normal-case" />
          </div>
        </div>
        <Constellation />
        <Voice />
        <Lenses />
      </main>

      <footer className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-5 text-center">
        <div aria-hidden className="absolute inset-0 bg-[url(/art/hero.webp)] bg-cover bg-center opacity-30 mix-blend-screen" />
        {/* white light arriving, before it splits into the bars below */}
        <div aria-hidden className="beam absolute inset-0" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 flex flex-col gap-2 opacity-90">
          {[...REFRACT, "converge" as const].map((k) => (
            <span key={k} data-ray className="h-[3px] origin-left" style={{ background: LENSES[k].color }} />
          ))}
        </div>
        <div className="relative">
          <h2 data-split className="font-display text-[19vw] leading-[0.86] md:text-[min(15vw,24svh)]">
            Ask once.
            <br />
            <em>See it whole.</em>
          </h2>
          <div className="mb-6 mt-[min(3rem,5svh)]">
            <Magnetic href="/chat" big>Start asking</Magnetic>
          </div>
        </div>
        <p className="absolute bottom-12 font-mono text-[10px] uppercase tracking-[0.25em] text-mute">Prism &middot; one question, many minds</p>
      </footer>
      </ClickSpark>
    </div>
  );
}

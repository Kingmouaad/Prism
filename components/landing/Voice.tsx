"use client";

import { useRef } from "react";
import { LENSES, REFRACT } from "@/lib/contract";
import { gsap, useGSAP, useCanvas, MOTION } from "./ui";

const COLORS = [...REFRACT, "converge" as const].map((k) => LENSES[k].color);

export default function Voice() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const near = useRef(0); // 1 while the pointer is on the orb
  const level = useRef(0);

  // A demo waveform. The landing page never asks for the microphone.
  useCanvas(canvas, (ctx, w, h, t) => {
    level.current += (near.current - level.current) * 0.05;
    const r = Math.min(w, h) * 0.3;
    const speech = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7) * Math.sin(t * 0.6 + 1));
    const amp = r * (0.09 * speech + 0.1 * level.current);
    ctx.globalCompositeOperation = "lighter";
    COLORS.forEach((color, i) => {
      for (const [width, alpha] of [[9, 0.09], [1.5, 0.9]]) {
        ctx.beginPath();
        for (let k = 0; k <= 160; k++) {
          const a = (k / 160) * Math.PI * 2;
          const n = Math.sin(a * 3 + t * 2 + i * 1.3) + 0.6 * Math.sin(a * 5 - t * 2.6 + i * 2.1) + 0.3 * Math.sin(a * 9 + t * 4 + i);
          const d = r + n * amp;
          ctx.lineTo(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d);
        }
        ctx.closePath();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.globalAlpha = alpha;
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  });

  useGSAP(() => {
    gsap.matchMedia().add(MOTION, () => {
      gsap.fromTo("[data-word]", { opacity: 0.12 }, {
        opacity: 1,
        stagger: 0.1,
        ease: "none",
        scrollTrigger: { trigger: "[data-said]", start: "top 90%", end: "top 45%", scrub: true },
      });
    });
  }, { scope: root });

  return (
    <section ref={root} className="relative grid items-center gap-10 border-y border-line px-5 py-28 md:grid-cols-2 md:px-12 md:py-40">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-mute">03 / Voice</p>
        <h2 data-split className="mt-6 font-display text-6xl leading-[0.95] md:text-[8vw]">Say it out loud.</h2>
        <p data-fade className="mt-8 max-w-sm leading-relaxed text-mute">
          Speak your question and watch the orb move with your voice. Have the answer read back to you if you like.
        </p>
      </div>
      <div
        className="relative aspect-square w-full max-w-xl justify-self-center"
        onPointerEnter={() => { near.current = 1; }}
        onPointerLeave={() => { near.current = 0; }}
      >
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        <p data-said className="absolute inset-0 m-auto flex h-fit max-w-[46%] flex-wrap justify-center gap-x-2 text-center font-display text-2xl italic leading-tight md:text-3xl">
          {"“What would I do if I wasn’t afraid?”".split(" ").map((word, i) => (
            <span key={i} data-word>{word}</span>
          ))}
        </p>
      </div>
    </section>
  );
}

"use client";

import { useRef } from "react";
import { LENSES, REFRACT } from "@/lib/contract";
import { Magnetic, useCanvas } from "./ui";

const RAYS = [...REFRACT, "converge" as const].map((k) => LENSES[k]);

export default function Hero() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<number | null>(null); // pointer height, 0..1
  const source = useRef(0.62);

  useCanvas(canvas, (ctx, w, h, t) => {
    const small = w < 768;
    const s = small ? w * 0.44 : Math.min(w * 0.22, h * 0.4);
    const cx = w * (small ? 0.46 : 0.62);
    const cy = h * (small ? 0.27 : 0.36);
    const th = s * 0.866;
    const A = [cx, cy - th * 0.62];
    const B = [cx - s / 2, cy + th * 0.38];
    const C = [cx + s / 2, cy + th * 0.38];
    const mix = (p: number[], q: number[], k: number) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];

    const want = pointer.current ?? (small ? 0.36 : 0.5) + Math.sin(t * 0.5) * 0.05;
    source.current += (want - source.current) * 0.06;
    const sy = source.current * h;
    const E = mix(B, A, 0.5);
    const k = 0.56 + (source.current - 0.5) * 0.14; // where the light leaves the right face
    const X = mix(A, C, k);

    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    const line = (p: number[], q: number[], color: string | CanvasGradient, width: number, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
      ctx.stroke();
    };

    // white beam in
    const S = [-30, sy];
    for (const [width, alpha] of [[18, 0.04], [7, 0.1], [1.6, 0.95]]) line(S, E, "#f3f0e8", width, alpha);

    // inside the glass
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = "#f3f0e8";
    ctx.beginPath();
    ctx.moveTo(E[0], E[1]);
    ctx.lineTo(...(mix(A, C, k - 0.045) as [number, number]));
    ctx.lineTo(...(mix(A, C, k + 0.06) as [number, number]));
    ctx.fill();

    // the spectrum out
    const base = (small ? 0.42 : 0.24) - (source.current - 0.5) * 0.5;
    const spread = small ? 0.15 : 0.095;
    const len = Math.hypot(w, h);
    RAYS.forEach((lens, i) => {
      const a = base + (i - 2) * spread + Math.sin(t * 0.8 + i) * 0.006;
      const dx = Math.cos(a), dy = Math.sin(a);
      const end = [X[0] + dx * len, X[1] + dy * len];
      const g = ctx.createLinearGradient(X[0], X[1], X[0] + dx * w * 0.6, X[1] + dy * w * 0.6);
      g.addColorStop(0, lens.color);
      g.addColorStop(1, lens.color + "26");
      ctx.globalAlpha = 0.17;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(X[0], X[1]);
      ctx.lineTo(X[0] + Math.cos(a - spread * 0.46) * len, X[1] + Math.sin(a - spread * 0.46) * len);
      ctx.lineTo(X[0] + Math.cos(a + spread * 0.46) * len, X[1] + Math.sin(a + spread * 0.46) * len);
      ctx.fill();
      line(X, end, g, 2, 0.95);
      // light in flight
      ctx.fillStyle = lens.color;
      for (let k = 0; k < 4; k++) {
        const d = ((t * 0.12 + k / 4 + i * 0.07) % 1) * w * 0.7;
        ctx.globalAlpha = 0.9;
        ctx.fillRect(X[0] + dx * d, X[1] + dy * d - 1.5, 3, 3);
      }
      if (!small) {
        const d = Math.min((w - 110 - X[0]) / dx, len);
        ctx.globalAlpha = 1;
        ctx.font = "11px ui-monospace, monospace";
        ctx.fillText(lens.name.toUpperCase(), X[0] + dx * d, X[1] + dy * d - 7);
      }
    });

    // the prism
    ctx.globalCompositeOperation = "source-over";
    const glass = ctx.createLinearGradient(B[0], A[1], C[0], C[1]);
    glass.addColorStop(0, "rgba(243,240,232,0.13)");
    glass.addColorStop(0.55, "rgba(243,240,232,0.02)");
    glass.addColorStop(1, "rgba(243,240,232,0.09)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = glass;
    ctx.strokeStyle = "rgba(243,240,232,0.65)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(A[0], A[1]);
    ctx.lineTo(B[0], B[1]);
    ctx.lineTo(C[0], C[1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    line(A, [cx + s * 0.09, B[1] - th * 0.16], "#f3f0e8", 1, 0.2);
    line(B, [cx + s * 0.09, B[1] - th * 0.16], "#f3f0e8", 1, 0.2);
    line(C, [cx + s * 0.09, B[1] - th * 0.16], "#f3f0e8", 1, 0.2);
    ctx.globalAlpha = 1;
  });

  return (
    <header
      className="relative flex h-svh min-h-[600px] flex-col justify-end overflow-hidden px-5 pb-10 md:px-12 md:pb-12"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = (e.clientY - r.top) / r.height;
      }}
      onPointerLeave={() => { pointer.current = null; }}
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink via-ink/70 to-transparent" />
      <h1 data-hero className="relative font-display text-[18vw] leading-[0.86] tracking-[-0.02em] md:text-[min(12.5vw,23svh)]">
        One question.
        <br />
        <em>Many minds.</em>
      </h1>
      <div className="relative mt-7 flex flex-col items-start gap-6 border-t border-line pt-6 md:flex-row md:items-center md:justify-between">
        <p data-fade className="max-w-md text-sm leading-relaxed text-mute md:text-base">
          PRISM refracts what you ask into four points of view, side by side, then brings them back into one answer.
        </p>
        <div data-fade className="flex items-center gap-8">
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.25em] text-mute lg:block">Scroll to split the light</span>
          <Magnetic href="/chat">Ask a question</Magnetic>
        </div>
      </div>
    </header>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
export { gsap, useGSAP, ScrollTrigger, SplitText };

export const MOTION = "(prefers-reduced-motion: no-preference)";
export const FINE = "(pointer: fine) and (prefers-reduced-motion: no-preference)";

/** A pill link that leans toward the pointer. */
export function Magnetic({ href, children, big }: { href: string; children: ReactNode; big?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(() => {
    const el = ref.current!;
    gsap.matchMedia().add(FINE, () => {
      const x = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3" });
      const y = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });
      const move = (e: PointerEvent) => {
        const r = el.parentElement!.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * 0.35);
        y((e.clientY - r.top - r.height / 2) * 0.35);
      };
      const leave = () => { x(0); y(0); };
      const zone = el.parentElement!;
      zone.addEventListener("pointermove", move);
      zone.addEventListener("pointerleave", leave);
      return () => { zone.removeEventListener("pointermove", move); zone.removeEventListener("pointerleave", leave); };
    });
  });
  return (
    <span className="inline-block p-3 -m-3">
      <span ref={ref} className="inline-block">
        <Link
          href={href}
          className={`group inline-flex items-center gap-4 whitespace-nowrap rounded-full border border-paper bg-paper font-mono uppercase tracking-[0.18em] text-ink transition-colors hover:bg-ink hover:text-paper ${big ? "px-10 py-7 text-sm md:px-16 md:py-9 md:text-base" : "px-7 py-4 text-xs"}`}
        >
          {children}
          <span aria-hidden className="transition-transform group-hover:translate-x-1">&rarr;</span>
        </Link>
      </span>
    </span>
  );
}

export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const el = ref.current!;
    gsap.matchMedia().add(FINE, () => {
      const x = gsap.quickTo(el, "x", { duration: 0.25, ease: "power3" });
      const y = gsap.quickTo(el, "y", { duration: 0.25, ease: "power3" });
      const move = (e: PointerEvent) => {
        gsap.set(el, { autoAlpha: 1 });
        x(e.clientX);
        y(e.clientY);
        const hot = (e.target as Element).closest("a,button");
        gsap.to(el.firstChild, { scale: hot ? 2.4 : 1, duration: 0.25, overwrite: "auto" });
      };
      window.addEventListener("pointermove", move);
      return () => window.removeEventListener("pointermove", move);
    });
  });
  return (
    <div ref={ref} aria-hidden className="pointer-events-none invisible fixed left-0 top-0 z-50 mix-blend-difference">
      <div className="-ml-4 -mt-4 size-8 rounded-full border border-white" />
    </div>
  );
}

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

/** Sizes a canvas (DPR <= 1.5) and runs `draw` at 30 fps, only while on screen and the tab is visible. */
export function useCanvas(ref: RefObject<HTMLCanvasElement | null>, draw: Draw) {
  const fn = useRef(draw);
  useEffect(() => { fn.current = draw; });
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, visible = false;
    const paint = (ms: number) => {
      ctx.clearRect(0, 0, w, h);
      fn.current(ctx, w, h, still ? 0 : ms / 1000);
    };
    // Slow drifting light looks the same at 30 fps, and costs half.
    let last = 0;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (ms - last < 32) return;
      last = ms;
      paint(ms);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      if (visible && !document.hidden && !still) raf = requestAnimationFrame(loop);
    };
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(performance.now());
    });
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); });
    ro.observe(canvas);
    io.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [ref]);
}

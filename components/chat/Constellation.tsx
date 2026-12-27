"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { LENSES, type Msg } from "@/lib/contract";
import { starMap } from "./tree";

type View = { x: number; y: number; k: number };
const clampK = (k: number) => Math.min(4, Math.max(0.25, k));

export default function Constellation({ messages, active, onJump, onClose }: { messages: Msg[]; active: Set<string>; onJump: (id: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const stars = useMemo(() => starMap(messages), [messages]);
  const at = useMemo(() => new Map(stars.map((s) => [s.msg.id, s])), [stars]);
  // view.x/y is the map point at the centre of the screen.
  const [view, setView] = useState<View>(() => {
    const xs = stars.map((s) => s.x);
    const ys = stars.map((s) => s.y);
    const w = Math.max(...xs) - Math.min(...xs) + 200;
    const h = Math.max(...ys) - Math.min(...ys) + 200;
    const fit = typeof window === "undefined" ? 1 : Math.min(window.innerWidth / w, (window.innerHeight - 120) / h, 1.4);
    return { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, k: Math.max(0.45, fit) };
  });
  const [hover, setHover] = useState<Msg | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragged = useRef(false);

  const zoom = (factor: number) => setView((v) => ({ ...v, k: clampK(v.k * factor) }));
  const pan = (dx: number, dy: number) => setView((v) => ({ ...v, x: v.x - dx / v.k, y: v.y - dy / v.k }));

  useEffect(() => {
    dialog.current!.showModal();
    const el = svg.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0015));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-edge]", { strokeDashoffset: 1, duration: 0.8, stagger: 0.04, ease: "power2.out" });
        gsap.from("[data-core]", { scale: 0, transformOrigin: "50% 50%", duration: 0.5, stagger: 0.04, ease: "back.out(3)" });
      });
    },
    { scope: svg },
  );

  const move = (e: PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, next);
    if (other) {
      zoom(Math.hypot(next.x - other.x, next.y - other.y) / (Math.hypot(prev.x - other.x, prev.y - other.y) || 1));
      dragged.current = true;
    } else {
      if (Math.hypot(next.x - prev.x, next.y - prev.y) > 2) dragged.current = true;
      pan(next.x - prev.x, next.y - prev.y);
    }
  };
  const up = (e: PointerEvent) => pointers.current.delete(e.pointerId);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label="Constellation: map of this conversation"
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-ink text-paper"
      onKeyDown={(e) => {
        const step = 60;
        if (e.key === "ArrowLeft") pan(step, 0);
        else if (e.key === "ArrowRight") pan(-step, 0);
        else if (e.key === "ArrowUp") pan(0, step);
        else if (e.key === "ArrowDown") pan(0, -step);
        else if (e.key === "+" || e.key === "=") zoom(1.25);
        else if (e.key === "-") zoom(0.8);
        else return;
        e.preventDefault();
      }}
    >
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-5">
        <div>
          <h2 className="font-display text-4xl">Constellation</h2>
          <p className="label text-mute">Drag to pan · scroll or pinch to zoom · pick a star to jump</p>
        </div>
        <div className="pointer-events-auto flex gap-2">
          <button onClick={() => zoom(1.25)} aria-label="Zoom in" className="pill bg-ink">+</button>
          <button onClick={() => zoom(0.8)} aria-label="Zoom out" className="pill bg-ink">−</button>
          <button onClick={() => dialog.current!.close()} className="pill label bg-ink">Close</button>
        </div>
      </header>

      <svg
        ref={svg}
        className="size-full cursor-grab touch-none select-none active:cursor-grabbing"
        onPointerDown={(e) => {
          dragged.current = false;
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
      >
        <svg x="50%" y="50%" overflow="visible">
          <g transform={`scale(${view.k}) translate(${-view.x} ${-view.y})`}>
            {stars.map(({ msg, x, y }) => {
              const parent = at.get(msg.parentId ?? "");
              if (!parent) return null;
              const on = active.has(msg.id);
              const color = msg.lens ? LENSES[msg.lens].color : "var(--color-paper)";
              return (
                <path
                  key={msg.id}
                  data-edge
                  d={`M${parent.x} ${parent.y}L${x} ${y}`}
                  pathLength={1}
                  strokeDasharray={1}
                  stroke={color}
                  strokeOpacity={on ? 0.9 : 0.25}
                  strokeWidth={on ? 1.6 : 1}
                  fill="none"
                />
              );
            })}
            {stars.map(({ msg, x, y }, i) => {
              const color = msg.lens ? LENSES[msg.lens].color : "var(--color-paper)";
              const who = msg.lens ? LENSES[msg.lens].name : "You";
              const jump = () => {
                onJump(msg.id);
                dialog.current!.close();
              };
              return (
                <g
                  key={msg.id}
                  className="star cursor-pointer"
                  transform={`translate(${x} ${y})`}
                  tabIndex={0}
                  role="button"
                  aria-label={`${who}: ${msg.content.slice(0, 80)}${active.has(msg.id) ? " (on the current branch)" : ""}`}
                  onClick={() => !dragged.current && jump()}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== " ") return;
                    e.preventDefault();
                    jump();
                  }}
                  onFocus={(e) => {
                    setHover(msg);
                    if (e.currentTarget.matches(":focus-visible")) setView((v) => ({ ...v, x, y }));
                  }}
                  onPointerEnter={() => setHover(msg)}
                >
                  <circle r={18} fill="transparent" />
                  <circle className="ring opacity-0" r={14} fill="none" stroke="var(--color-paper)" />
                  <circle className="twinkle" style={{ animationDelay: `${(i % 7) * 0.4}s` }} r={msg.lens ? 11 : 7} fill={color} fillOpacity={active.has(msg.id) ? 0.22 : 0.08} />
                  <circle data-core r={msg.lens ? 5 : 3} fill={color} />
                  <text y={26} textAnchor="middle" className="label" fontSize={9} fill="var(--color-mute)">
                    {msg.lens ? who : msg.content.length > 14 ? `${msg.content.slice(0, 13)}…` : msg.content}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </svg>

      {hover && (
        <div aria-hidden className="pointer-events-none absolute inset-x-3 bottom-3 mx-auto max-w-xl border border-line bg-coal p-4">
          <p className="label mb-1" style={{ color: hover.lens ? LENSES[hover.lens].color : "var(--color-paper)" }}>{hover.lens ? LENSES[hover.lens].name : "You"}</p>
          <p className="line-clamp-3 text-sm">{hover.content}</p>
        </div>
      )}
    </dialog>
  );
}

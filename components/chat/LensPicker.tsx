"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, useState, type KeyboardEvent } from "react";
import { LENSES, type Lens } from "@/lib/contract";

export default function LensPicker({ options, value, onChange }: { options: Lens[]; value: Lens; onChange: (l: Lens) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useGSAP(
    () => {
      if (!open) return;
      root.current!.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[role=listbox]", { opacity: 0, y: 10, scale: 0.96, transformOrigin: "bottom left", duration: 0.22, ease: "power3.out" });
        gsap.from("[role=option]", { opacity: 0, x: -10, stagger: 0.035, duration: 0.25, ease: "power2.out" });
      });
    },
    { scope: root, dependencies: [open] },
  );

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") return close();
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    if (!open) return setOpen(true);
    const items = [...root.current!.querySelectorAll<HTMLElement>("[role=option]")];
    items[(items.indexOf(document.activeElement as HTMLElement) + step + items.length) % items.length]?.focus();
  };

  return (
    <div ref={root} onKeyDown={onKeyDown} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)} className="relative">
      <button ref={button} type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`Lens: ${LENSES[value].name}`} onClick={() => setOpen(!open)} className="pill label">
        <span className="size-2 rounded-full" style={{ background: LENSES[value].color, boxShadow: `0 0 10px 1px ${LENSES[value].color}` }} />
        {LENSES[value].name}
        <span aria-hidden className={`text-mute transition-transform ${open ? "rotate-180" : ""}`}>⌃</span>
      </button>
      {open && (
        <ul role="listbox" aria-label="Lens" className="absolute bottom-full left-0 z-20 mb-2 w-60 rounded-2xl border border-line bg-coal p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.6)]">
          {options.map((l) => (
            <li key={l} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={l === value}
                // Safari does not focus a clicked button, which would close the list before the click lands.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(l);
                  close();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-line/60 focus-visible:bg-line/60 focus-visible:outline-none!"
              >
                <span aria-hidden className="h-7 w-0.5 rounded-full" style={{ background: LENSES[l].color }} />
                <span className="min-w-0 flex-1">
                  <span className="label block" style={{ color: LENSES[l].color }}>{LENSES[l].name}</span>
                  <span className="block text-xs text-mute">{LENSES[l].tagline}</span>
                </span>
                {l === value && <span aria-hidden>●</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

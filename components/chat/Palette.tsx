"use client";
import { useEffect, useRef, useState } from "react";

export type Command = { id: string; group: string; label: string; color?: string; run: () => void };

/** Ctrl+K: every action and past question, one search box away. */
export default function Palette({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  // ponytail: searches titles of the 50 conversations already loaded; search messages on the server when that is not enough.
  const found = commands.filter((c) => `${c.group} ${c.label}`.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  // Braces matter: newer Chrome returns a promise from scrollIntoView, and an effect must not.
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, query]);

  const choose = (c?: Command) => {
    if (!c) return;
    dialog.current?.close();
    c.run();
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      aria-label="Command menu"
      className="mx-auto mt-[12vh] w-[min(92vw,36rem)] overflow-hidden rounded-2xl border border-line bg-coal p-0 text-paper backdrop:bg-ink/75 backdrop:backdrop-blur-sm"
    >
      <div aria-hidden className="h-px bg-[linear-gradient(90deg,var(--color-red),var(--color-amber),var(--color-green),var(--color-blue),var(--color-violet))]" />
      <input
        autoFocus
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            choose(found[active]);
          }
          const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
          if (step && found.length) {
            e.preventDefault();
            setActive((active + step + found.length) % found.length);
          }
        }}
        role="combobox"
        aria-expanded="true"
        aria-controls="commands"
        aria-activedescendant={found[active] && `cmd-${found[active].id}`}
        aria-label="Search commands and past questions"
        placeholder="Search your questions, or type a command…"
        className="field-input w-full border-b border-line bg-transparent px-5 py-4 text-base placeholder:text-mute"
      />
      <ul ref={list} id="commands" role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto p-2">
        {found.length === 0 && <li className="px-3 py-6 text-center text-sm text-mute">Nothing matches.</li>}
        {found.map((c, i) => (
          <li key={c.id} role="presentation">
            {c.group !== found[i - 1]?.group && <p className="label px-3 pb-1 pt-3 text-mute">{c.group}</p>}
            <button
              id={`cmd-${c.id}`}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={i === active}
              onMouseMove={() => setActive(i)}
              onClick={() => choose(c)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${i === active ? "bg-line" : ""}`}
            >
              <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: c.color ?? "var(--color-mute)" }} />
              <span className="min-w-0 flex-1 truncate">{c.label}</span>
              {i === active && <span aria-hidden className="text-mute">↵</span>}
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}

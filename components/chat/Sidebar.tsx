"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { ConversationSummary } from "@/lib/contract";

type Props = {
  open: boolean;
  items: ConversationSummary[] | null;
  error: string;
  current: string | null;
  onOpen: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
  onRetry: () => void;
  footer: ReactNode;
};

export default function Sidebar({ open, items, error, current, onOpen, onNew, onDelete, onClose, onRetry, footer }: Props) {
  const [asking, setAsking] = useState<string | null>(null);
  return (
    <>
      {open && <button aria-label="Close history" onClick={onClose} className="fixed inset-0 z-20 bg-ink/70 md:hidden" />}
      <aside
        aria-label="History"
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        className={`fixed inset-y-0 left-0 z-30 flex w-72 shrink-0 flex-col border-r border-line bg-ink transition-[transform,visibility] duration-300 md:static md:w-64 md:translate-x-0 ${open ? "" : "max-md:invisible max-md:-translate-x-full"}`}
      >
        <div className="flex items-center justify-between px-5 pt-5">
          <Link href="/" className="font-display text-3xl leading-none">Prism</Link>
          <button onClick={onClose} className="label text-mute md:hidden">Close</button>
        </div>
        <button onClick={onNew} className="pill label mx-4 mt-5 justify-center py-2.5">+ New question</button>
        <p className="label px-5 pb-2 pt-6 text-mute">History</p>
        <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {error && (
            <li className="px-3 text-sm text-red">
              {error} <button onClick={onRetry} className="underline">Retry</button>
            </li>
          )}
          {!error && items === null && <li className="px-3 text-sm text-mute">Loading…</li>}
          {items?.length === 0 && <li className="px-3 text-sm text-mute">Nothing yet. Ask something.</li>}
          {items?.map((c) => (
            <li key={c.id} className={`group border-l ${c.id === current ? "border-paper bg-coal" : "border-transparent"}`}>
              {asking === c.id ? (
                <div role="group" aria-label={`Delete ${c.title}?`} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <span className="mr-auto">Delete this?</span>
                  <button
                    autoFocus
                    onClick={async () => {
                      await onDelete(c.id);
                      setAsking(null);
                    }}
                    className="label text-red"
                  >
                    Delete
                  </button>
                  <button onClick={() => setAsking(null)} className="label text-mute">Keep</button>
                </div>
              ) : (
                <div className="flex items-center">
                  <button
                    onClick={() => onOpen(c.id)}
                    aria-current={c.id === current ? "page" : undefined}
                    className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm"
                  >
                    {c.title}
                  </button>
                  <button
                    onClick={() => setAsking(c.id)}
                    aria-label={`Delete ${c.title}`}
                    className="px-3 py-2 text-mute hover:text-red md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100"
                  >
                    ×
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {footer}
      </aside>
    </>
  );
}

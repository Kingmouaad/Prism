"use client";
import { useRef, type RefObject } from "react";
import { LENSES, REFRACT, type Lens } from "@/lib/contract";
import ClickSpark from "../bits/ClickSpark";
import { useMic } from "./voice";

export const PICKABLE: Lens[] = ["direct", "skeptic", "builder", "poet", "teacher"];

type Props = {
  input: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (v: string) => void;
  refract: boolean;
  onRefract: (v: boolean) => void;
  lens: Lens;
  onLens: (l: Lens) => void;
  busy: boolean;
  sending: boolean;
  forking: Lens | null;
  onCancelFork: () => void;
  onSubmit: () => void;
  onStop: () => void;
};

export default function Composer({ input, ...p }: Props) {
  const before = useRef("");
  const { onChange } = p;
  const { orb, ...mic } = useMic((said) => onChange(`${before.current}${said}`));

  return (
    <form
      id="composer"
      onSubmit={(e) => {
        e.preventDefault();
        mic.stop();
        p.onSubmit();
      }}
      className="mx-auto w-full max-w-3xl px-3 pb-3 sm:pb-5"
    >
      {p.forking && (
        <p className="label mb-2 flex items-center gap-2 text-mute">
          <span className="size-2 rounded-full" style={{ background: LENSES[p.forking].color }} />
          Forking from the {LENSES[p.forking].name} reply
          <button type="button" onClick={p.onCancelFork} className="ml-1 underline">cancel</button>
        </p>
      )}
      <div className={`border bg-coal transition-colors focus-within:border-paper/60 ${p.refract ? "border-paper/40" : "border-line"}`}>
        {p.refract && <div aria-hidden className="h-px bg-[linear-gradient(90deg,var(--color-red),var(--color-amber),var(--color-green),var(--color-blue))]" />}
        <textarea
          ref={input}
          value={p.value}
          onChange={(e) => p.onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          rows={1}
          maxLength={4000}
          aria-label="Your question"
          placeholder={p.refract ? "Ask once, hear four minds…" : "Ask anything…"}
          className="field-sizing-content block max-h-40 min-h-12 w-full resize-none bg-transparent px-4 pt-3 text-base focus-visible:outline-none! placeholder:text-mute"
        />
        <div className="flex flex-wrap items-center gap-1.5 p-2 sm:gap-2">
          <button
            type="button"
            aria-pressed={p.refract}
            onClick={() => p.onRefract(!p.refract)}
            title="Split into four lenses (or type /refract)"
            className={`pill label ${p.refract ? "border-paper bg-paper text-ink" : ""}`}
          >
            <span aria-hidden>△</span> <span className="max-[359px]:sr-only">Refract</span>
          </button>
          {!p.refract && (
            <label className="pill label">
              <span className="size-2 rounded-full" style={{ background: LENSES[p.lens].color }} />
              <span className="sr-only">Lens</span>
              <select value={p.lens} onChange={(e) => p.onLens(e.target.value as Lens)} className="-my-[6px] h-8 cursor-pointer bg-coal uppercase outline-offset-4">
                {PICKABLE.map((l) => (
                  <option key={l} value={l}>{LENSES[l].name}</option>
                ))}
              </select>
            </label>
          )}
          <div className="ml-auto flex items-center gap-2">
          {mic.supported && (
            <button
              type="button"
              aria-pressed={mic.listening}
              aria-label={mic.listening ? "Stop listening" : "Speak your question"}
              onClick={() => {
                if (mic.listening) return mic.stop();
                before.current = p.value && `${p.value} `;
                mic.start();
              }}
              className="pill label relative"
            >
              <span className="relative grid size-3 place-items-center">
                <span ref={mic.listening ? orb : undefined} className={`absolute size-3 rounded-full transition-transform duration-75 ${mic.listening ? "bg-paper/40" : ""}`} />
                <span className={`size-2 rounded-full ${mic.listening ? "bg-paper" : "border border-paper"}`} />
              </span>
              <span className="compact">{mic.listening ? "Listening" : "Voice"}</span>
            </button>
          )}
          <ClickSpark sparkColor={REFRACT.map((l) => LENSES[l].color)} sparkCount={12} sparkRadius={36} disabled={!p.refract || p.busy} className="h-auto! w-auto!">
          {p.busy ? (
            <button type="button" onClick={p.onStop} className="pill label border-paper">
              <span aria-hidden className="size-2 bg-paper" /> Stop
            </button>
          ) : (
            <button type="submit" disabled={!p.value.trim() || p.sending} className="pill label bg-paper text-ink">
              {p.sending ? "Sending" : "Ask"} <span aria-hidden>↑</span>
            </button>
          )}
          </ClickSpark>
          </div>
        </div>
      </div>
      {mic.error && <p role="alert" className="mt-1 text-sm text-red">{mic.error}</p>}
    </form>
  );
}

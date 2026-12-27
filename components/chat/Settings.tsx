"use client";
import { useEffect, useRef, useState } from "react";
import { getInstructions, saveInstructions } from "@/lib/client";

/** What every lens should know about you. Native dialog: focus trap and Escape come free. */
export default function Settings({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dialog.current?.showModal();
    getInstructions().then(setText, (e: Error) => setError(e.message));
  }, []);

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="about-title" className="m-auto w-[min(92vw,32rem)] rounded-2xl border border-line bg-coal p-6 text-paper backdrop:bg-ink/75 backdrop:backdrop-blur-sm">
      <h2 id="about-title" className="font-display text-4xl leading-none">About you</h2>
      <p className="mt-2 text-sm text-mute">Every lens reads this before answering. Who you are, what you are working on, how you like answers.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveInstructions(text ?? "").then(() => dialog.current?.close(), (x: Error) => setError(x.message));
        }}
      >
        <textarea
          value={text ?? ""}
          onChange={(e) => setText(e.target.value)}
          disabled={text === null}
          maxLength={600}
          rows={5}
          aria-labelledby="about-title"
          placeholder="I study computer science. Explain with code examples and keep it short."
          className="mt-4 w-full resize-none rounded-xl border border-line bg-ink p-3 text-base placeholder:text-mute/60"
        />
        <p className="label mt-1 text-right text-mute">{text?.length ?? 0} / 600</p>
        {error && <p role="alert" className="text-sm text-red">{error}</p>}
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={() => dialog.current?.close()} className="pill label">Cancel</button>
          <button disabled={text === null} className="pill label bg-paper text-ink">Save</button>
        </div>
      </form>
    </dialog>
  );
}

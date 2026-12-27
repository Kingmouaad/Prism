"use client";
import { useEffect, useRef, useState } from "react";
import { getProfile, saveProfile, type Profile } from "@/lib/client";
import { LENS_COLORS } from "@/lib/contract";

const FIELD = "w-full rounded-xl border border-line bg-ink p-3 text-base placeholder:text-mute/60";

/** What every lens should know about you, and a lens you write yourself. Native dialog: focus trap and Escape come free. */
export default function Settings({ onClose, onSaved }: { onClose: () => void; onSaved: (p: Profile) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dialog.current?.showModal();
    getProfile().then(setProfile, (e: Error) => setError(e.message));
  }, []);

  const lens = profile?.lens ?? { name: "", color: LENS_COLORS[0], prompt: "" };
  const change = (next: Partial<Profile["lens"]>) => setProfile((p) => p && { ...p, lens: { ...p.lens, ...next } });

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="yours-title" className="m-auto max-h-[92dvh] w-[min(92vw,32rem)] overflow-y-auto rounded-2xl border border-line bg-coal p-6 text-paper backdrop:bg-ink/75 backdrop:backdrop-blur-sm">
      <h2 id="yours-title" className="font-display text-4xl leading-none">Make it yours</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!profile) return;
          saveProfile(profile).then(
            () => {
              onSaved(profile);
              dialog.current?.close();
            },
            (x: Error) => setError(x.message),
          );
        }}
      >
        <fieldset disabled={!profile} className="space-y-3">
          <label className="mt-5 block">
            <span className="label">About you</span>
            <span className="mb-2 mt-1 block text-sm text-mute">Every lens reads this before answering.</span>
            <textarea
              value={profile?.instructions ?? ""}
              onChange={(e) => setProfile((p) => p && { ...p, instructions: e.target.value })}
              maxLength={600}
              rows={3}
              placeholder="I study computer science. Explain with code and keep it short."
              className={`${FIELD} resize-none`}
            />
          </label>
          <div className="border-t border-line pt-4">
            <p className="label" style={{ color: lens.color }}>Your own lens</p>
            <p className="mb-2 mt-1 text-sm text-mute">Name it, colour it, tell it how to think. Leave the description empty for none.</p>
            <input value={lens.name} onChange={(e) => change({ name: e.target.value })} maxLength={20} required={!!lens.prompt.trim()} aria-label="Lens name" placeholder="The Examiner" className={FIELD} />
            <div role="radiogroup" aria-label="Lens colour" className="my-3 flex gap-3">
              {LENS_COLORS.map((c) => (
                <label key={c} className="cursor-pointer">
                  <input type="radio" name="color" value={c} checked={lens.color === c} onChange={() => change({ color: c })} aria-label={c} className="peer sr-only" />
                  <span className="block size-7 rounded-full ring-paper ring-offset-2 ring-offset-coal peer-checked:ring-2 peer-focus-visible:ring-2" style={{ background: c }} />
                </label>
              ))}
            </div>
            <textarea value={lens.prompt} onChange={(e) => change({ prompt: e.target.value })} maxLength={500} rows={3} aria-label="How your lens thinks" placeholder="Ask me one hard exam question back, then give the model answer." className={`${FIELD} resize-none`} />
          </div>
        </fieldset>
        {error && <p role="alert" className="mt-2 text-sm text-red">{error}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={() => dialog.current?.close()} className="pill label">Cancel</button>
          <button disabled={!profile} className="pill label bg-paper text-ink">Save</button>
        </div>
      </form>
    </dialog>
  );
}

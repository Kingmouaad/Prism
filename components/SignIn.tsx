"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Link from "next/link";
import { useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { authClient } from "@/lib/auth-client";
import { LENSES, REFRACT } from "@/lib/contract";

const SPECTRUM = `linear-gradient(90deg, ${REFRACT.map((l) => LENSES[l].color).join(", ")}, var(--color-violet))`;

/** A box that lights up in all the colours when you are in it. */
function Field({ label, children, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; children?: React.ReactNode }) {
  return (
    <div data-rise className="group relative rounded-xl p-px">
      <span aria-hidden className="absolute inset-0 rounded-xl bg-line" />
      <span aria-hidden className="absolute inset-0 rounded-xl opacity-0 transition-opacity duration-300 group-focus-within:opacity-100" style={{ background: SPECTRUM }} />
      <label className="relative flex items-center rounded-[11px] bg-coal px-4 pb-2 pt-2.5">
        <span className="min-w-0 flex-1">
          <span className="label block text-mute">{label}</span>
          <input {...input} className="field-input mt-1 w-full bg-transparent text-base text-paper placeholder:text-mute/50" />
        </span>
        {children}
      </label>
    </div>
  );
}

export default function SignIn() {
  const root = useRef<HTMLElement>(null);
  const [creating, setCreating] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-art]", { scale: 1.12, duration: 2.4, ease: "power3.out" });
        gsap.from("[data-rise]", { y: 22, opacity: 0, stagger: 0.07, duration: 0.7, ease: "power3.out", delay: 0.1 });
        gsap.from("[data-ray]", { scaleX: 0, transformOrigin: "left", stagger: 0.12, duration: 0.9, ease: "power3.inOut", delay: 0.3 });
      });
    },
    { scope: root },
  );

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setBusy(true);
    setError("");
    const result = await (creating
      ? authClient.signUp.email({ email, password, name: String(form.get("name")) })
      : authClient.signIn.email({ email, password })
    ).catch(() => ({ error: { message: "Lost the connection." } }));
    if (result.error) {
      setError(result.error.message ?? "That did not work.");
      setBusy(false);
    }
    // A full load, so nothing remembered from before (or from another account) survives.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- the full load is the point
    else window.location.assign("/chat");
  }

  return (
    <main ref={root} className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
      <section className="relative flex h-56 flex-col justify-between overflow-hidden p-5 sm:h-72 lg:h-auto lg:border-r lg:border-line lg:p-12">
        {/* eslint-disable-next-line @next/next/no-img-element -- already a sized, compressed webp */}
        <img data-art src="/art/hero.webp" alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover opacity-70" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ink/50" />
        <Link href="/" className="relative self-start font-display text-3xl">Prism</Link>
        <div className="relative">
          <p data-rise className="font-display text-4xl leading-[0.95] sm:text-5xl lg:text-7xl">
            One question,<br />
            <em>many minds.</em>
          </p>
          <ul className="mt-8 hidden grid-cols-4 gap-4 lg:grid">
            {REFRACT.map((l) => (
              <li key={l}>
                <span data-ray className="block h-px" style={{ background: LENSES[l].color, boxShadow: `0 0 14px 1px ${LENSES[l].color}` }} />
                <span data-rise className="label mt-3 block" style={{ color: LENSES[l].color }}>{LENSES[l].name}</span>
                <span data-rise className="mt-1 block text-sm text-mute">{LENSES[l].tagline}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="beam flex items-start justify-center px-5 py-8 lg:items-center">
        <div className="w-full max-w-sm">
          <h1 data-rise className="font-display text-5xl leading-none">{creating ? "Join the light." : "Welcome back."}</h1>
          <p data-rise className="mt-3 text-mute">{creating ? "Free: 20 answers every day. No card." : "Your conversations are where you left them."}</p>

          <div data-rise role="group" aria-label="Sign in or create an account" className="relative mt-8 grid grid-cols-2 rounded-full border border-line p-1">
            <span aria-hidden className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-paper transition-transform duration-300 ${creating ? "translate-x-full" : ""}`} />
            {[false, true].map((mode) => (
              <button
                key={String(mode)}
                type="button"
                aria-pressed={creating === mode}
                onClick={() => {
                  setCreating(mode);
                  setError("");
                }}
                className={`label relative py-2.5 transition-colors ${creating === mode ? "text-ink" : "text-mute"}`}
              >
                {mode ? "Create account" : "Sign in"}
              </button>
            ))}
          </div>

          {/* post, so a submit before the script loads can never put the password in the address bar */}
          <form method="post" onSubmit={submit} className="mt-6 space-y-3">
            {creating && <Field label="Name" name="name" required maxLength={60} autoComplete="name" placeholder="What should we call you?" />}
            <Field label="Email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
            <Field
              label="Password"
              name="password"
              type={show ? "text" : "password"}
              required
              minLength={8}
              maxLength={128}
              autoComplete={creating ? "new-password" : "current-password"}
              placeholder="At least 8 characters"
            >
              <button type="button" aria-pressed={show} onClick={() => setShow(!show)} className="label self-stretch pl-3 text-mute hover:text-paper">
                {show ? "Hide" : "Show"}
              </button>
            </Field>
            {error && <p role="alert" className="text-sm text-red">{error}</p>}
            <div data-rise className="pt-2">
              <button
                disabled={busy}
                className="group label flex w-full items-center justify-center gap-3 rounded-full bg-paper py-4 text-ink transition-[box-shadow,opacity] hover:shadow-[0_0_32px_rgba(243,240,232,0.35)] disabled:opacity-60"
              >
                {busy ? "One moment…" : creating ? "Create account" : "Sign in"}
                <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
              </button>
            </div>
          </form>
          <p data-rise className="mt-6 text-center text-sm text-mute">
            <Link href="/pricing" className="underline underline-offset-4 hover:text-paper">See the plans</Link>
          </p>
        </div>
      </section>
    </main>
  );
}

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

type Mode = "in" | "up" | "forgot" | "reset";

const COPY: Record<Mode, { title: string; line: string; button: string }> = {
  in: { title: "Welcome back.", line: "Your conversations are where you left them.", button: "Sign in" },
  up: { title: "Join the light.", line: "Free: 20 answers every day. No card.", button: "Create account" },
  forgot: { title: "Lost the key?", line: "We will email you a link to choose a new password.", button: "Send the link" },
  reset: { title: "A new password.", line: "Choose one you have not used here before.", button: "Save password" },
};

export default function SignIn({ email: emailOn = false, reset = false }: { email?: boolean; reset?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<Mode>(reset ? "reset" : "in");
  const [sent, setSent] = useState("");
  const creating = mode === "up";
  const { title, line, button } = COPY[mode];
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
    const lost = () => ({ data: null, error: { message: "Lost the connection.", code: "" } });
    const result = await (mode === "up"
      ? authClient.signUp.email({ email, password, name: String(form.get("name")), callbackURL: "/chat" })
      : mode === "in"
        ? authClient.signIn.email({ email, password, callbackURL: "/chat" })
        : mode === "forgot"
          ? authClient.requestPasswordReset({ email, redirectTo: "/reset" })
          : authClient.resetPassword({ newPassword: password, token: new URLSearchParams(window.location.search).get("token") ?? "" })
    ).catch(lost);
    setBusy(false);
    // Signing in before confirming sends a fresh link.
    if (result.error?.code === "EMAIL_NOT_VERIFIED") return setSent(`We sent a new link to ${email}. Open it to confirm your email.`);
    if (result.error) return setError(result.error.message ?? "That did not work.");
    if (mode === "forgot") return setSent(`If ${email} has an account, a reset link is on its way.`);
    if (mode === "up" && !(result.data && "token" in result.data && result.data.token)) return setSent(`We sent a link to ${email}. Open it to confirm your email.`);
    setBusy(true);
    // A full load, so nothing remembered from before (or from another account) survives.
    window.location.assign(mode === "reset" ? "/signin" : "/chat");
  }

  const go = (next: Mode) => {
    setMode(next);
    setError("");
    setSent("");
  };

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
          <h1 data-rise className="font-display text-5xl leading-none">{sent ? "Check your inbox." : title}</h1>
          <p data-rise className="mt-3 text-mute">{sent || line}</p>

          {(mode === "in" || mode === "up") && (
            <div data-rise role="group" aria-label="Sign in or create an account" className="relative mt-8 grid grid-cols-2 rounded-full border border-line p-1">
              <span aria-hidden className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-paper transition-transform duration-300 ${creating ? "translate-x-full" : ""}`} />
              {(["in", "up"] as const).map((m) => (
                <button key={m} type="button" aria-pressed={mode === m} onClick={() => go(m)} className={`label relative py-2.5 transition-colors ${mode === m ? "text-ink" : "text-mute"}`}>
                  {COPY[m].button}
                </button>
              ))}
            </div>
          )}

          {/* post, so a submit before the script loads can never put the password in the address bar */}
          <form method="post" onSubmit={submit} hidden={!!sent} className="mt-6 space-y-3">
            {creating && <Field label="Name" name="name" required maxLength={60} autoComplete="name" placeholder="What should we call you?" />}
            {mode !== "reset" && <Field label="Email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />}
            {mode !== "forgot" && <Field
              label={mode === "reset" ? "New password" : "Password"}
              name="password"
              type={show ? "text" : "password"}
              required
              minLength={8}
              maxLength={128}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              placeholder="At least 8 characters"
            >
              <button type="button" aria-pressed={show} onClick={() => setShow(!show)} className="label self-stretch pl-3 text-mute hover:text-paper">
                {show ? "Hide" : "Show"}
              </button>
            </Field>}
            {mode === "in" && emailOn && (
              <button type="button" onClick={() => go("forgot")} className="block py-1 text-sm text-mute underline underline-offset-4 hover:text-paper">
                Forgot your password?
              </button>
            )}
            {error && <p role="alert" className="text-sm text-red">{error}</p>}
            <div data-rise className="pt-2">
              <button
                disabled={busy}
                className="group label flex w-full items-center justify-center gap-3 rounded-full bg-paper py-4 text-ink transition-[box-shadow,opacity] hover:shadow-[0_0_32px_rgba(243,240,232,0.35)] disabled:opacity-60"
              >
                {busy ? "One moment…" : button}
                <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
              </button>
            </div>
          </form>
          <p data-rise className="mt-6 flex justify-center gap-6 text-sm text-mute">
            {mode === "reset" ? (
              <Link href="/signin" className="underline underline-offset-4 hover:text-paper">Back to sign in</Link>
            ) : (
              (mode === "forgot" || sent) && <button type="button" onClick={() => go("in")} className="underline underline-offset-4 hover:text-paper">Back to sign in</button>
            )}
            <Link href="/pricing" className="underline underline-offset-4 hover:text-paper">See the plans</Link>
          </p>
        </div>
      </section>
    </main>
  );
}

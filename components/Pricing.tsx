"use client";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { PLANS, planOf, type Plan } from "@/lib/plans";

const COLORS: Record<Plan, string> = { free: "var(--color-green)", plus: "var(--color-blue)", pro: "var(--color-violet)" };

export default function Pricing() {
  const { data } = authClient.useSession();
  const current = data ? planOf((data.user as { plan?: string }).plan) : null;
  return (
    <main className="beam min-h-dvh px-5 py-6 md:px-12">
      <nav className="flex items-center justify-between">
        <Link href="/" className="font-display text-3xl">Prism</Link>
        <Link href={data ? "/chat" : "/signin"} className="pill label">{data ? "Back to chat" : "Sign in"}</Link>
      </nav>
      <div className="mx-auto max-w-5xl">
        <h1 className="mt-14 font-display text-5xl leading-none md:text-7xl">Choose your light.</h1>
        <p className="mt-4 max-w-xl text-mute">A Refract uses four answers, Converge one. Allowances reset at midnight UTC.</p>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {(Object.keys(PLANS) as Plan[]).map((key) => (
            <article key={key} className="flex flex-col border-t-2 bg-coal p-6" style={{ borderColor: COLORS[key] }}>
              <h2 className="font-display text-4xl" style={{ color: COLORS[key] }}>{PLANS[key].name}</h2>
              <p className="mt-2 text-sm text-mute">{PLANS[key].blurb}</p>
              <p className="mt-8 font-display text-6xl leading-none">{PLANS[key].daily}</p>
              <p className="label mt-2 text-mute">answers a day</p>
              <div className="mt-8">
                {current === key ? (
                  <p className="pill label w-full justify-center border-paper">Your plan</p>
                ) : key === "free" ? (
                  !data && <Link href="/signin" className="pill label w-full justify-center">Start free</Link>
                ) : (
                  <button disabled className="pill label w-full justify-center">Coming soon</button>
                )}
              </div>
            </article>
          ))}
        </div>
        <p className="mt-8 text-sm text-mute">Paid plans are not on sale yet. Nothing here asks for a card.</p>
      </div>
    </main>
  );
}

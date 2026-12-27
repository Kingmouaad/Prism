"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { PLANS, type Plan } from "@/lib/plans";

type Usage = { plan: Plan; used: number; limit: number };

/** Who you are and what is left today. \`tick\` changes whenever an answer does. */
export default function Account({ tick, onAbout }: { tick: string; onAbout: () => void }) {
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  const [usage, setUsage] = useState<Usage | null>(null);
  const signedIn = !!data;

  useEffect(() => {
    if (!isPending && !signedIn) router.replace("/signin");
  }, [isPending, signedIn, router]);
  useEffect(() => {
    if (signedIn) fetch("/api/usage", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(setUsage, () => {});
  }, [signedIn, tick]);

  if (!data) return null;
  return (
    <div className="border-t border-line px-5 py-4 text-sm">
      <p className="truncate">{data.user.name}</p>
      {usage && (
        <>
          <p className="label mt-2 text-mute">
            {PLANS[usage.plan].name} · {Math.max(0, usage.limit - usage.used)} of {usage.limit} left today
          </p>
          <div aria-hidden className="mt-2 h-0.5 bg-line">
            <div className="h-full bg-paper" style={{ width: `${Math.min(100, (usage.used / usage.limit) * 100)}%` }} />
          </div>
        </>
      )}
      <div className="mt-3 flex flex-wrap justify-between gap-x-3">
        <button onClick={onAbout} className="label w-full py-1 text-left">Make it yours</button>
        <Link href="/pricing" className="label py-1">Plans</Link>
        <button
          onClick={async () => {
            await authClient.signOut();
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- the full load is the point
            window.location.assign("/");
          }}
          className="label py-1 text-mute"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

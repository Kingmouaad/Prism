"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { memo, useEffect, useRef, useState } from "react";
import { LENSES, REFRACT, type Lens, type Msg } from "@/lib/contract";
import ClickSpark from "../bits/ClickSpark";
import Copy from "./Copy";
import SpotlightCard from "./bits/SpotlightCard";
import Text from "./Text";
import type { Turn as TurnData } from "./tree";

export type Live = { conversationId: string; userId: string; lens: Lens; status: "waiting" | "streaming" | "error" | "stopped"; text: string; since: number; error?: string };

export type Actions = {
  run: (userId: string, lens: Lens) => void;
  fork: (reply: Msg) => void;
  speak: (id: string, text: string) => void;
  freshDone: () => void;
  share: (userId: string) => void;
};

type Props = {
  turn: TurnData;
  live: Partial<Record<Lens, Live>>;
  fresh: boolean;
  busy: boolean;
  canSpeak: boolean;
  speaking: string | null;
  actions: Actions;
};

const WAITING: Partial<Record<Lens, string[]>> = {
  direct: ["Thinking", "Lining up the words"],
  skeptic: ["Looking for the crack", "Doubting the premise", "Reading the fine print"],
  builder: ["Sketching the plan", "Sorting the first step", "Measuring twice"],
  poet: ["Turning it sideways", "Listening for an image", "Waiting on a metaphor"],
  teacher: ["Finding the first principle", "Choosing an example", "Drawing it on the board"],
  custom: ["Thinking your way", "Following your brief"],
  converge: ["Gathering the four beams", "Weighing the disagreements", "Bringing it to a point"],
};

function Waiting({ lens, since }: { lens: Lens; since: number }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const seconds = Math.max(0, Math.round((now - since) / 1000));
  const phrases = WAITING[lens]!;
  return (
    <div className="space-y-3">
      <p className="label flex justify-between text-mute">
        <span role="status">{phrases[Math.floor(seconds / 4) % phrases.length]}…</span>
        <span aria-hidden>{seconds}s</span>
      </p>
      <div className="sweep" />
      {[92, 100, 78, 60].map((w, i) => (
        <div key={w} aria-hidden className="ghost" style={{ width: `${w}%`, animationDelay: `${i * 0.18}s` }} />
      ))}
    </div>
  );
}

/** One lens's answer in whatever state it is in. */
function Reply({ lens, reply, live, chosen, showContinue, ...p }: { lens: Lens; reply?: Msg; live?: Live; chosen?: boolean; showContinue?: boolean } & Pick<Props, "busy" | "canSpeak" | "speaking" | "actions"> & { userId: string }) {
  const text = live ? live.text : (reply?.content ?? "");
  const pending = live?.status === "waiting";
  return (
    <div style={{ "--beam": LENSES[lens].color } as React.CSSProperties}>
      {pending && <Waiting lens={lens} since={live.since} />}
      {!pending && text && <Text text={text} className={`text-[15px] ${live?.status === "streaming" ? "[&>:last-child]:caret" : ""}`} />}
      {live?.status === "error" && <p role="alert" className="mt-2 text-sm text-red">{live.error}</p>}
      {live?.status === "stopped" && <p className="label mt-2 text-mute">Stopped</p>}
      {(!live || live.status === "error" || live.status === "stopped") && (
        <div className="actions label mt-2 flex flex-wrap gap-x-4 text-mute [&_button:hover]:text-paper">
          {live && <button disabled={p.busy && live.status !== "error"} onClick={() => p.actions.run(p.userId, lens)}>↻ Retry</button>}
          {!live && !reply && <button onClick={() => p.actions.run(p.userId, lens)}>Ask the {LENSES[lens].name}</button>}
          {!live && reply && (
            <>
              <Copy text={reply.content} />
              <button onClick={() => p.actions.run(p.userId, lens)} disabled={p.busy} title="Uses one of today's answers">↻ Again</button>
              <button onClick={() => p.actions.fork(reply)} disabled={p.busy}>⑂ Fork from here</button>
              {p.canSpeak && (
                <button aria-pressed={p.speaking === reply.id} onClick={() => p.actions.speak(reply.id, reply.content)}>
                  {p.speaking === reply.id ? "■ Stop reading" : "▶ Read aloud"}
                </button>
              )}
              {showContinue && chosen && <span className="text-paper">● Carrying on from this</span>}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Emblem({ lens }: { lens: Lens }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/art/${lens}.webp`} alt="" width={36} height={36} onError={(e) => (e.currentTarget.style.visibility = "hidden")} className="size-9 rounded-full object-cover" />;
}

const SPECTRUM = REFRACT.map((l) => LENSES[l].color);
const X = [50, 150, 250, 350]; // column centres in the 400-wide fan

/** The question split through a prism into four columns, and back into one. */
function Prism({ turn, live, fresh, actions, ...p }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [beam, setBeam] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [active, setActive] = useState(0);
  const [converging, setConverging] = useState(false);
  const userId = turn.user.id;
  const replyOf = (l: Lens) => turn.replies.find((r) => r.lens === l);
  const merged = replyOf("converge");
  const mergeLive = live.converge;
  const ready = REFRACT.filter((l) => replyOf(l) && !live[l]).length;
  const streaming = REFRACT.some((l) => live[l]?.status === "waiting" || live[l]?.status === "streaming");

  // Split: beam leaves the composer, hits the prism, fans out.
  useGSAP(
    () => {
      if (!fresh) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Wait one frame so the thread has scrolled the turn into place before measuring.
        gsap.set("[data-fan], [data-col], [data-chip], [data-merge]", { opacity: 0 });
        const id = requestAnimationFrame(() => {
          const from = document.getElementById("composer")!.getBoundingClientRect();
          const to = root.current!.querySelector("[data-prism]")!.getBoundingClientRect();
          setBeam({ x1: from.left + from.width / 2, y1: from.top, x2: to.left + to.width / 2, y2: to.bottom - 6 });
        });
        return () => cancelAnimationFrame(id);
      });
      mm.add("(prefers-reduced-motion: reduce)", () => actions.freshDone());
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (!beam) return;
      gsap
        .timeline({
          onComplete: () => {
            setBeam(null);
            actions.freshDone();
          },
        })
        .fromTo("[data-beam]", { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: "power3.in" })
        .fromTo("[data-prism]", { rotate: 0, scale: 1 }, { rotate: 120, scale: 1.35, duration: 0.3, ease: "power2.out", transformOrigin: "50% 66%" })
        .to("[data-prism]", { rotate: 360, scale: 1, duration: 0.5, ease: "back.out(2)" })
        .to("[data-beam]", { strokeDashoffset: -1, duration: 0.35, ease: "power2.out" }, "<")
        .fromTo("[data-fan]", { opacity: 1, clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.55, ease: "power2.out" }, "<0.05")
        .to("[data-chip]", { opacity: 1, stagger: 0.08, duration: 0.2 }, "-=0.3")
        .fromTo("[data-col]", { opacity: 0, y: 28 }, { opacity: 1, y: 0, stagger: 0.09, duration: 0.5, ease: "power3.out" }, "<")
        .to("[data-merge]", { opacity: 1, duration: 0.3 });
    },
    { scope: root, dependencies: [beam] },
  );

  // Converge: the four colours travel back to one point, then the answer opens.
  useGSAP(
    () => {
      if (!converging) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const box = root.current!.querySelector<HTMLElement>("[data-merge]")!;
        gsap
          .timeline()
          .fromTo("[data-fanin]", { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.7, ease: "power2.in" })
          .fromTo(
            "[data-dot]",
            { opacity: 1, x: (i) => (i - 1.5) * (box.offsetWidth / 4), y: -70, scale: 1 },
            { x: 0, y: 0, scale: 0.6, duration: 0.8, ease: "power3.in" },
            0,
          )
          .to("[data-dot]", { opacity: 0, duration: 0.1 })
          .fromTo("[data-flash]", { opacity: 1, scale: 0 }, { opacity: 0, scale: 9, duration: 0.7, ease: "power2.out" }, "<")
          .fromTo("[data-card]", { opacity: 0, scale: 0.92, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 0.6, ease: "power3.out" }, "<0.1");
      });
    },
    { scope: root, dependencies: [converging] },
  );

  const show = (i: number) => {
    const el = strip.current!;
    el.scrollTo({ left: (el.children[i] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft, behavior: "smooth" });
    setActive(i);
  };

  return (
    <div ref={root}>
      {beam && (
        <svg aria-hidden className="pointer-events-none fixed inset-0 z-40 size-full">
          <line data-beam {...beam} pathLength={1} stroke="var(--color-paper)" strokeWidth={2} strokeDasharray={1} strokeDashoffset={1} />
        </svg>
      )}

      <div aria-hidden className="flex flex-col items-center">
        <svg viewBox="0 0 40 36" className="h-9 w-10 overflow-visible" data-prism>
          <path d="M20 2 38 34H2Z" fill="var(--color-coal)" stroke="var(--color-paper)" strokeWidth="1.2" />
        </svg>
        <svg data-fan viewBox="0 0 400 60" preserveAspectRatio="none" className="h-14 w-full">
          {REFRACT.map((l, i) => (
            <path key={l} d={`M200 0C200 34 ${X[i]} 24 ${X[i]} 60`} fill="none" stroke={LENSES[l].color} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      </div>

      <div className="grid grid-cols-4">
        {REFRACT.map((l, i) => (
          <button
            key={l}
            data-chip
            onClick={() => show(i)}
            aria-label={`Show the ${LENSES[l].name}`}
            className={`label flex flex-col items-center gap-1.5 py-2 sm:pointer-events-none max-sm:text-[9px] ${active === i ? "max-sm:bg-coal" : ""}`}
            style={{ color: LENSES[l].color }}
            tabIndex={-1}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {LENSES[l].name}
          </button>
        ))}
      </div>

      <div
        ref={strip}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / (e.currentTarget.clientWidth * 0.88)))}
        className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto pt-3 [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:overflow-visible xl:grid-cols-4"
      >
        {REFRACT.map((l) => (
          <SpotlightCard
            key={l}
            data-col
            role="article"
            aria-label={LENSES[l].name}
            spotlightColor={LENSES[l].color}
            intensity={0.12}
            proximity={0}
            className="w-[88%] shrink-0 snap-start rounded-none! border-t-2 p-4! sm:w-auto"
            style={{ borderColor: LENSES[l].color, "--spotlight-card-surface": "var(--color-coal)" } as React.CSSProperties}
          >
            <header className="mb-3 flex items-center gap-3">
              <Emblem lens={l} />
              <div>
                <h3 className="font-display text-2xl leading-none" style={{ color: LENSES[l].color }}>{LENSES[l].name}</h3>
                <p className="label mt-1 text-[10px] text-mute">{LENSES[l].tagline}</p>
              </div>
            </header>
            <Reply lens={l} userId={userId} reply={replyOf(l)} live={live[l]} actions={actions} chosen={turn.chosen?.lens === l} showContinue {...p} />
          </SpotlightCard>
        ))}
      </div>

      {(replyOf("custom") || live.custom) && (
        <article aria-label={LENSES.custom.name} className="mt-3 border-t-2 bg-coal p-4" style={{ borderColor: LENSES.custom.color }}>
          <h3 className="font-display mb-3 text-2xl leading-none" style={{ color: LENSES.custom.color }}>{LENSES.custom.name}</h3>
          <Reply lens="custom" userId={userId} reply={replyOf("custom")} live={live.custom} actions={actions} chosen={turn.chosen?.lens === "custom"} showContinue {...p} />
        </article>
      )}

      <ClickSpark sparkColor={SPECTRUM} sparkCount={16} sparkRadius={80} sparkSize={18} disabled={Boolean(merged || mergeLive) || ready < 2 || streaming}>
      <div data-merge className="relative mt-2">
        {!merged && !mergeLive ? (
          <div className="flex flex-col items-center gap-2 py-4">
            <button
              disabled={ready < 2 || streaming || p.busy}
              onClick={() => {
                setConverging(true);
                actions.run(userId, "converge");
              }}
              className="pill label border-violet px-6 py-3 text-violet"
            >
              <span aria-hidden>▽</span> Converge
            </button>
            {ready < 2 && !streaming && <p className="label text-mute">Needs two answers</p>}
          </div>
        ) : (
          <>
            <svg data-fanin aria-hidden viewBox="0 0 400 60" preserveAspectRatio="none" className="h-14 w-full">
              {REFRACT.map((l, i) => (
                <path key={l} d={`M${X[i]} 0C${X[i]} 36 200 26 200 60`} fill="none" stroke={LENSES[l].color} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-14 flex justify-center">
              {REFRACT.map((l) => (
                <span key={l} data-dot className="absolute size-3 rounded-full opacity-0" style={{ background: LENSES[l].color }} />
              ))}
              <span data-flash className="absolute size-6 rounded-full bg-violet opacity-0 blur-sm" />
            </div>
            <article data-card aria-label="Converged answer" className="mx-auto max-w-2xl border border-violet/50 bg-coal p-5 sm:p-7">
              <header className="mb-4 flex items-center gap-3">
                <Emblem lens="converge" />
                <h3 className="font-display text-3xl leading-none text-violet">Converged</h3>
              </header>
              <Reply lens="converge" userId={userId} reply={merged} live={mergeLive} actions={actions} chosen={turn.chosen?.lens === "converge"} showContinue {...p} />
            </article>
          </>
        )}
      </div>
      </ClickSpark>
    </div>
  );
}

function TurnView(props: Props) {
  const { turn, live, actions, busy } = props;
  const lenses = [...new Set([...turn.replies.map((r) => r.lens ?? "direct"), ...(Object.keys(live) as Lens[])])];
  const split = props.fresh || lenses.includes("converge") || lenses.filter((l) => REFRACT.includes(l)).length > 1;
  return (
    <section data-turn={turn.user.id} className="pb-12">
      <p className="label mb-2 text-mute">You asked</p>
      <h2 className={`font-display mb-6 whitespace-pre-wrap leading-[1.05] [overflow-wrap:anywhere] ${turn.user.content.length > 140 ? "text-2xl" : "text-4xl md:text-5xl"}`}>
        {turn.user.content}
      </h2>
      {(turn.user.file || turn.replies.length > 0) && (
        <div className="label -mt-3 mb-6 flex flex-wrap items-center gap-2 text-mute">
          {turn.user.file && (
            <span className="pill">
              <span aria-hidden>▤</span> <span className="max-w-48 truncate normal-case">{turn.user.file}</span>
            </span>
          )}
          {turn.replies.length > 0 && (
            <button onClick={() => actions.share(turn.user.id)} disabled={busy} title="Make a public link to this question and its answers" className="pill">
              <span aria-hidden>↗</span> Share
            </button>
          )}
        </div>
      )}
      {split ? (
        <Prism {...props} />
      ) : (
        <div className="max-w-2xl">
          {lenses.length === 0 && (
            <p className="text-sm text-mute">
              No reply yet. <button disabled={busy} onClick={() => actions.run(turn.user.id, "direct")} className="underline">Ask again</button>
            </p>
          )}
          {lenses.map((l) => (
            <article key={l} aria-label={`${LENSES[l].name} reply`} className="border-l-2 pl-4" style={{ borderColor: LENSES[l].color }}>
              <p className="label mb-2" style={{ color: LENSES[l].color }}>{LENSES[l].name}</p>
              <Reply {...props} lens={l} userId={turn.user.id} reply={turn.replies.find((r) => (r.lens ?? "direct") === l)} live={live[l]} />
            </article>
          ))}
          {lenses.length > 0 && !busy && turn.replies.length > 0 && (
            <button onClick={() => REFRACT.filter((l) => !lenses.includes(l)).forEach((l) => actions.run(turn.user.id, l))} className="pill label mt-4">
              <span aria-hidden>△</span> Refract this question
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default memo(TurnView);

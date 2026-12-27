"use client";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { deleteConversation, getConversation, listConversations, renameConversation, sendMessage, streamReply } from "@/lib/client";
import { LENSES, REFRACT, type ConversationSummary, type Lens, type Msg } from "@/lib/contract";
import Account from "../Account";
import Composer, { PICKABLE } from "./Composer";
import Empty from "./Empty";
import Palette, { type Command } from "./Palette";
import Settings from "./Settings";
import Sidebar from "./Sidebar";
import { branch } from "./tree";
import TurnView, { type Actions, type Live } from "./Turn";
import { useReadAloud } from "./voice";

type Conversation = { id: string; messages: Msg[] };
// The star map is downloaded the first time someone opens it.
const Constellation = dynamic(() => import("./Constellation"));
// By id, not by ref: the command menu builds these actions while rendering.
const focusComposer = () => document.querySelector<HTMLTextAreaElement>("#composer textarea")?.focus();
const NONE: Partial<Record<Lens, Live>> = {};

/** The address bar is the state: ?c=conversation&at=message. Next keeps useSearchParams in step with the history API. */
function go(c: string | null, at: string | null, replace = false) {
  const query = new URLSearchParams({ ...(c && { c }), ...(c && at && { at }) }).toString();
  window.history[replace ? "replaceState" : "pushState"](null, "", query ? `/chat?${query}` : "/chat");
}

const merge = (a: Msg[], b: Msg[]) => [...new Map([...a, ...b].map((m) => [m.id, m])).values()].sort((x, y) => x.createdAt.localeCompare(y.createdAt));
const reason = (e: unknown) => (e instanceof TypeError ? "Lost the connection." : e instanceof Error ? e.message : "Something went wrong.");

export default function Chat() {
  const params = useSearchParams();
  const id = params.get("c");
  const at = params.get("at");

  const [history, setHistory] = useState<ConversationSummary[] | null>(null);
  const [historyError, setHistoryError] = useState("");
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [loadError, setLoadError] = useState<{ id: string; text: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [live, setLive] = useState<Record<string, Live>>({});
  const [draft, setDraft] = useState("");
  const [refract, setRefract] = useState(false);
  const [lens, setLens] = useState<Lens>("direct");
  const [forked, setForked] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [map, setMap] = useState(false);
  const [panel, setPanel] = useState<"commands" | "about" | null>(null);
  const controllers = useRef(new Map<string, AbortController>());
  const input = useRef<HTMLTextAreaElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const { supported: canSpeak, speaking, toggle: speak } = useReadAloud();

  const messages = useMemo(() => (conversation && conversation.id === id ? conversation.messages : []), [conversation, id]);
  const forking = forked !== null && forked === at;
  const turns = useMemo(() => branch(messages, at, !forking), [messages, at, forking]);
  const liveByTurn = useMemo(() => {
    const out: Record<string, Partial<Record<Lens, Live>>> = {};
    for (const l of Object.values(live)) (out[l.userId] ??= {})[l.lens] = l;
    return out;
  }, [live]);
  const busy = Object.values(live).some((l) => l.conversationId === id && (l.status === "waiting" || l.status === "streaming"));
  const last = turns.at(-1);
  const loading = id !== null && conversation?.id !== id && loadError?.id !== id;

  const refreshHistory = useCallback(
    () =>
      listConversations().then(
        (list) => {
          setHistory(list);
          setHistoryError("");
        },
        (e) => setHistoryError(reason(e)),
      ),
    [],
  );
  useEffect(() => void refreshHistory(), [refreshHistory]);

  const load = useCallback((conversationId: string) => {
    return getConversation(conversationId).then((found) => {
      setConversation((c) => ({ id: conversationId, messages: c?.id === conversationId ? merge(found.messages, c.messages) : found.messages }));
    });
  }, []);
  useEffect(() => {
    if (!id) return;
    load(id).then(
      () => setLoadError(null),
      (e) => setLoadError({ id, text: reason(e) }),
    );
  }, [id, load, attempt]);

  // Bring the newest turn to the top when it changes; streaming never yanks the reader around after that.
  const lastId = last?.user.id;
  useEffect(() => {
    const box = scroller.current;
    const el = lastId && box?.querySelector<HTMLElement>(`[data-turn="${lastId}"]`);
    if (box && el) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 16;
  }, [lastId]);

  const run = useCallback(
    async (conversationId: string, userId: string, replyLens: Lens) => {
      const key = `${userId}|${replyLens}`;
      controllers.current.get(key)?.abort();
      const controller = new AbortController();
      controllers.current.set(key, controller);
      const patch = (next: Partial<Live>) => {
        if (controllers.current.get(key) !== controller) return;
        setLive((all) => ({ ...all, [key]: { ...all[key], ...next } }));
      };
      const drop = () =>
        setLive((all) => {
          const rest = { ...all };
          delete rest[key];
          return rest;
        });
      patch({ conversationId, userId, lens: replyLens, status: "waiting", text: "", since: Date.now(), error: undefined });
      let text = "";
      try {
        const reply = await streamReply(
          userId,
          replyLens,
          (soFar) => {
            text = soFar;
            patch({ status: "streaming", text: soFar });
          },
          controller.signal,
        );
        if (!reply.content.trim()) throw new Error("The model returned nothing.");
        setConversation((c) => (c?.id === conversationId ? { id: c.id, messages: merge(c.messages, [reply]) } : c));
        drop();
      } catch (e) {
        if (!controller.signal.aborted) return patch({ status: "error", error: reason(e) });
        patch({ status: "stopped" });
        // The server keeps what was written; swap our copy for the saved one once it is there.
        if (!text) return;
        setTimeout(async () => {
          const found = await getConversation(conversationId).catch(() => null);
          const saved = found?.messages.find((m) => m.parentId === userId && m.lens === replyLens && m.content.startsWith(text.slice(0, 40)));
          if (!saved || controllers.current.get(key) !== controller) return;
          setConversation((c) => (c?.id === conversationId ? { id: c.id, messages: merge(c.messages, [saved]) } : c));
          drop();
        }, 1000);
      }
    },
    [],
  );

  const stop = () => {
    for (const [key, l] of Object.entries(live)) if (l.conversationId === id) controllers.current.get(key)?.abort();
  };

  const submit = async (question?: string) => {
    let content = (question ?? draft).trim();
    let split = refract;
    const command = /^\/refract(\s+|$)/i.exec(content);
    if (command) {
      content = content.slice(command[0].length).trim();
      if (!content) {
        setRefract(!refract);
        setDraft("");
        return;
      }
      split = true;
    }
    if (!content || sending || busy || loading) return;
    setSending(true);
    setSendError("");
    try {
      const parentId = last ? (last.chosen?.id ?? last.user.parentId) : null;
      const { conversationId, message } = await sendMessage({ content, ...(id && { conversationId: id, parentId }) });
      setConversation((c) => ({ id: conversationId, messages: c?.id === conversationId ? merge(c.messages, [message]) : [message] }));
      if (split) setFresh(message.id);
      setForked(null);
      setDraft("");
      go(conversationId, message.id, id !== null);
      const lenses = split ? REFRACT : [lens];
      lenses.forEach((l) => run(conversationId, message.id, l));
      refreshHistory();
    } catch (e) {
      setSendError(reason(e));
    } finally {
      setSending(false);
    }
  };

  const open = (next: string | null) => {
    setForked(null);
    setFresh(null);
    setSendError("");
    setDrawer(false);
    go(next, null);
    if (!next) focusComposer();
  };

  const remove = async (target: string) => {
    try {
      await deleteConversation(target);
      for (const [key, l] of Object.entries(live)) if (l.conversationId === target) controllers.current.get(key)?.abort();
      if (target === id) open(null);
      await refreshHistory();
    } catch (e) {
      setHistoryError(reason(e));
    }
  };

  const rename = async (target: string, title: string) => {
    try {
      await renameConversation(target, title);
      await refreshHistory();
    } catch (e) {
      setHistoryError(reason(e));
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      setPanel((now) => (now ? null : "commands"));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const exportMarkdown = () => {
    const body = turns.map((t) => `## ${t.user.content}\n\n${t.replies.map((r) => `### ${LENSES[r.lens ?? "direct"].name}\n\n${r.content}`).join("\n\n")}`).join("\n\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([body], { type: "text/markdown" }));
    link.download = "prism-conversation.md";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const commands = (): Command[] => [
    { id: "new", group: "Actions", label: "New question", run: () => open(null) },
    { id: "refract", group: "Actions", label: refract ? "Turn Refract off" : "Turn Refract on", run: () => setRefract(!refract) },
    { id: "about", group: "Actions", label: "About you: tell the lenses how to answer", run: () => setPanel("about") },
    ...(messages.length
      ? [
          { id: "map", group: "Actions", label: "Open the constellation", run: () => setMap(true) },
          { id: "export", group: "Actions", label: "Export this conversation as Markdown", run: exportMarkdown },
        ]
      : []),
    ...PICKABLE.map((l) => ({
      id: l,
      group: "Lenses",
      label: `Ask as the ${LENSES[l].name}`,
      color: LENSES[l].color,
      run: () => {
        setRefract(false);
        setLens(l);
        focusComposer();
      },
    })),
    ...(history ?? []).map((c) => ({ id: c.id, group: "Past questions", label: c.title, run: () => open(c.id) })),
  ];

  // Stable across keystrokes and stream ticks so finished turns don't re-render.
  const actions = useMemo<Actions>(
    () => ({
      run: (userId, l) => id && run(id, userId, l),
      fork: (reply) => {
        setForked(reply.id);
        if (reply.lens && PICKABLE.includes(reply.lens)) setLens(reply.lens);
        go(id, reply.id, true);
        input.current?.focus();
      },
      speak,
      freshDone: () => setFresh(null),
    }),
    [id, run, speak],
  );

  const activeIds = useMemo(() => new Set(turns.flatMap((t) => [t.user.id, ...(t.chosen ? [t.chosen.id] : [])])), [turns]);
  const title = history?.find((c) => c.id === id)?.title;

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        open={drawer}
        items={history}
        error={historyError}
        current={id}
        onOpen={open}
        onNew={() => open(null)}
        onDelete={remove}
        onRename={rename}
        onClose={() => setDrawer(false)}
        onRetry={refreshHistory}
        footer={<Account tick={Object.values(live).map((l) => l.status).join() + messages.length} onAbout={() => setPanel("about")} />}
      />
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-line px-4 py-3">
          <button onClick={() => setDrawer(true)} className="pill label md:hidden">History</button>
          <p className="min-w-0 flex-1 truncate text-sm text-mute">{id ? title : "New question"}</p>
          <button onClick={() => setPanel("commands")} aria-keyshortcuts="Control+K Meta+K" className="pill label">
            <span aria-hidden>⌕</span> <span className="compact">Search</span> <kbd className="text-mute max-md:hidden">Ctrl K</kbd>
          </button>
          <button onClick={() => setMap(true)} disabled={messages.length === 0} className="pill label">
            <span aria-hidden>✦</span> <span className="compact">Constellation</span>
          </button>
        </header>

        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          <div className="mx-auto h-full w-full max-w-6xl px-4 pt-6 sm:px-6">
            {loadError && loadError.id === id && messages.length === 0 ? (
              <p role="alert" className="text-red">
                {loadError.text}{" "}
                <button onClick={() => setAttempt((n) => n + 1)} className="underline">Retry</button>{" "}
                <button onClick={() => open(null)} className="underline">Start a new question</button>
              </p>
            ) : loading ? (
              <p className="label text-mute" role="status">Opening…</p>
            ) : !id ? (
              <Empty onAsk={submit} />
            ) : (
              turns.map((turn) => (
                <TurnView
                  key={turn.user.id}
                  turn={turn}
                  live={liveByTurn[turn.user.id] ?? NONE}
                  fresh={fresh === turn.user.id}
                  busy={busy}
                  canSpeak={canSpeak}
                  speaking={speaking}
                  actions={actions}
                />
              ))
            )}
          </div>
        </div>

        {sendError && <p role="alert" className="mx-auto w-full max-w-3xl px-3 pb-2 text-sm text-red">{sendError}</p>}
        <Composer
          input={input}
          value={draft}
          onChange={setDraft}
          refract={refract}
          onRefract={setRefract}
          lens={lens}
          onLens={setLens}
          busy={busy}
          sending={sending}
          forking={forking ? (messages.find((m) => m.id === forked)?.lens ?? null) : null}
          onCancelFork={() => {
            setForked(null);
            go(id, null, true);
          }}
          onSubmit={submit}
          onStop={stop}
        />
      </main>

      {panel === "commands" && <Palette commands={commands()} onClose={() => setPanel((now) => (now === "commands" ? null : now))} />}
      {panel === "about" && <Settings onClose={() => setPanel(null)} />}
      {map && (
        <Constellation
          messages={messages}
          active={activeIds}
          onJump={(target) => {
            setForked(null);
            go(id, target, true);
          }}
          onClose={() => setMap(false)}
        />
      )}
    </div>
  );
}

// Browser-side calls to the API. The UI should use these rather than fetch directly.
import type { ConversationSummary, Lens, Msg } from "./contract";

async function ok(res: Response) {
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? `Request failed (${res.status})`);
  return res;
}

export const listConversations = async (): Promise<ConversationSummary[]> =>
  (await ok(await fetch("/api/conversations", { cache: "no-store" }))).json();

export const getConversation = async (id: string): Promise<{ id: string; title: string; messages: Msg[] }> =>
  (await ok(await fetch(`/api/conversations/${id}`, { cache: "no-store" }))).json();

export const deleteConversation = async (id: string) => {
  await ok(await fetch(`/api/conversations/${id}`, { method: "DELETE" }));
};

export const renameConversation = async (id: string, title: string) => {
  await ok(await fetch(`/api/conversations/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title }) }));
};

export const getInstructions = async (): Promise<string> => (await (await ok(await fetch("/api/profile", { cache: "no-store" }))).json()).instructions;

export const saveInstructions = async (instructions: string) => {
  await ok(await fetch("/api/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ instructions }) }));
};

/** Saves the user's message. No conversationId starts a new conversation. parentId is the reply being answered or forked from. */
export const sendMessage = async (input: {
  content: string;
  conversationId?: string;
  parentId?: string | null;
}): Promise<{ conversationId: string; message: Msg }> =>
  (
    await ok(
      await fetch("/api/messages", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) }),
    )
  ).json();

/** Streams one lens's answer to a saved user message. Resolves with the saved reply. "converge" needs the other lenses' replies to exist first. */
export async function streamReply(
  userMessageId: string,
  lens: Lens,
  onText: (textSoFar: string) => void,
  signal?: AbortSignal,
): Promise<Msg> {
  const res = await ok(
    await fetch("/api/reply", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userMessageId, lens }),
      signal,
    }),
  );
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let content = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    content += value;
    onText(content);
  }
  return {
    id: res.headers.get("x-message-id")!,
    parentId: userMessageId,
    role: "assistant",
    lens,
    content,
    createdAt: new Date().toISOString(),
  };
}

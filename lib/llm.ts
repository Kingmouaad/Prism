export type ChatTurn = { role: "system" | "user" | "assistant"; content: string };

/** Turns an OpenAI-style server-sent event stream into plain text pieces. */
export async function* deltas(body: AsyncIterable<Uint8Array>) {
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const chunk of body) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop()!;
    for (const line of lines) {
      const data = line.startsWith("data:") ? line.slice(5).trim() : "";
      if (!data || data === "[DONE]") continue;
      const event = JSON.parse(data);
      if (event.error) throw new Error(`Model error ${event.error.code}: ${event.error.message}`);
      const text: string | undefined = event.choices?.[0]?.delta?.content;
      if (text) yield text;
    }
  }
}

export async function chat(messages: ChatTurn[], signal?: AbortSignal) {
  const { LLM_BASE_URL = "http://127.0.0.1:11434/v1", LLM_API_KEY, LLM_MODEL = "mistral" } = process.env;
  // "a,b,c" means: try a, and if it is busy let OpenRouter fall back to the next (it takes up to three).
  const [first, ...rest] = LLM_MODEL.split(",");
  const model = rest.length ? { models: [first, ...rest] } : { model: first };
  // Thinking counts against max_tokens and can leave no room for the answer. Only OpenRouter takes this field.
  const quick = LLM_BASE_URL.includes("openrouter.ai") && { reasoning: { enabled: false } };
  const res = await fetch(`${LLM_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(LLM_API_KEY && { authorization: `Bearer ${LLM_API_KEY}` }) },
    body: JSON.stringify({ ...model, ...quick, messages, stream: true, max_tokens: 1200 }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(`Model returned ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return deltas(res.body);
}

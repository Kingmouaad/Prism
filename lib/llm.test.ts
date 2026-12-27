import assert from "node:assert/strict";
import { test } from "node:test";
import { deltas } from "./llm";

test("text survives chunks that split lines and characters", async () => {
  const sse = 'data: {"choices":[{"delta":{"content":"hé"}}]}\n\ndata: {"choices":[{"delta":{}}]}\n\ndata: {"choices":[{"delta":{"content":"llo"}}]}\n\ndata: [DONE]\n\n';
  const bytes = new TextEncoder().encode(sse);
  async function* oneByteAtATime() {
    for (const byte of bytes) yield new Uint8Array([byte]);
  }
  let out = "";
  for await (const piece of deltas(oneByteAtATime())) out += piece;
  assert.equal(out, "héllo");
});

test("an error sent inside the stream is thrown, not swallowed", async () => {
  async function* body() {
    yield new TextEncoder().encode('data: {"error":{"code":429,"message":"busy"}}\n');
  }
  await assert.rejects(async () => {
    for await (const piece of deltas(body())) void piece;
  }, /429/);
});

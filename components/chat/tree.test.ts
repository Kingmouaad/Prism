import assert from "node:assert/strict";
import { test } from "node:test";
import type { Lens, Msg } from "../../lib/contract";
import { branch, repliesByLens, starMap } from "./tree";

let n = 0;
const msg = (id: string, parentId: string | null, lens: Lens | null = null): Msg => ({
  id,
  parentId,
  role: lens ? "assistant" : "user",
  lens,
  content: id,
  createdAt: new Date(2026, 0, 1, 0, 0, n++).toISOString(),
});

// q1 → skeptic, poet, converge; follow-up from converge (q2); later a fork from skeptic (q3).
const tree = [
  msg("q1", null),
  msg("s", "q1", "skeptic"),
  msg("p", "q1", "poet"),
  msg("c", "q1", "converge"),
  msg("q2", "c"),
  msg("a2", "q2", "direct"),
  msg("q3", "s"),
  msg("a3", "q3", "direct"),
];
const ids = (at: string | null, extend?: boolean) => branch(tree, at, extend).map((t) => `${t.user.id}:${t.chosen?.id}`);

test("default branch is the one holding the newest message", () => {
  assert.deepEqual(ids(null), ["q1:s", "q3:a3"]);
});

test("jumping to a message follows its branch down", () => {
  assert.deepEqual(ids("q2"), ["q1:c", "q2:a2"]);
  assert.deepEqual(ids("c"), ["q1:c", "q2:a2"]);
});

test("forking stops at the reply", () => {
  assert.deepEqual(ids("p", false), ["q1:p"]);
  assert.deepEqual(ids("s", false), ["q1:s"]);
});

test("at a leaf, converge is carried on unless a reply was picked", () => {
  const leaf = tree.slice(0, 4);
  assert.equal(branch(leaf, null)[0].chosen?.id, "c");
  assert.equal(branch(leaf, "q1")[0].chosen?.id, "c");
  assert.equal(branch(leaf, "p")[0].chosen?.id, "p");
});

test("replies group by lens, newest wins, spectrum order", () => {
  const extra = [...tree, msg("s2", "q1", "skeptic")];
  assert.deepEqual(repliesByLens(extra, "q1").map((m) => m.id), ["s2", "p", "c"]);
});

test("star map: one star per message, parents between children", () => {
  const stars = new Map(starMap(tree, 10, 10).map((s) => [s.msg.id, s]));
  assert.equal(stars.size, tree.length);
  assert.equal(stars.get("q1")!.x, (stars.get("s")!.x + stars.get("c")!.x) / 2);
  assert.equal(stars.get("a3")!.y, 30);
  assert.deepEqual(branch([], null), []);
});

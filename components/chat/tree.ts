// Pure tree logic: which branch is on screen, which replies belong together, where the stars go.
import { LENSES, type Lens, type Msg } from "../../lib/contract";

export type Turn = { user: Msg; replies: Msg[]; chosen: Msg | null };

const order = Object.keys(LENSES) as Lens[];
/** Oldest first; ties keep array order. */
const byAge = (msgs: Msg[]) => [...msgs].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

function childMap(msgs: Msg[]) {
  const map = new Map<string | null, Msg[]>();
  for (const m of byAge(msgs)) map.set(m.parentId, [...(map.get(m.parentId) ?? []), m]);
  return map;
}

/** The latest reply per lens to one question, in spectrum order. `keep` wins over newer replies of its lens. */
export function repliesByLens(msgs: Msg[], userId: string, keep?: Msg): Msg[] {
  const latest = new Map<Lens, Msg>();
  for (const m of byAge(msgs)) if (m.role === "assistant" && m.parentId === userId) latest.set(m.lens ?? "direct", m);
  if (keep) latest.set(keep.lens ?? "direct", keep);
  return order.flatMap((l) => latest.get(l) ?? []);
}

/**
 * The active branch: root down to `at` (default: the newest message).
 * With `extend`, it carries on below `at` towards the newest descendant; without it (forking) it stops there.
 */
export function branch(msgs: Msg[], at: string | null, extend = true): Turn[] {
  const byId = new Map(msgs.map((m) => [m.id, m]));
  const kids = childMap(msgs);
  const target = (at ? byId.get(at) : undefined) ?? byAge(msgs).at(-1);
  if (!target) return [];

  const path: Msg[] = [];
  for (let m: Msg | undefined = target; m && !path.includes(m); m = byId.get(m.parentId ?? "")) path.unshift(m);

  if (extend) {
    // Newest timestamp anywhere under a node.
    const newest = new Map<string, string>();
    const walk = (m: Msg): string => {
      let t = m.createdAt;
      for (const k of kids.get(m.id) ?? []) {
        const u = walk(k);
        if (u > t) t = u;
      }
      newest.set(m.id, t);
      return t;
    };
    walk(target);
    for (;;) {
      const next = [...(kids.get(path.at(-1)!.id) ?? [])].sort((a, b) => newest.get(a.id)!.localeCompare(newest.get(b.id)!)).at(-1);
      if (!next) break;
      path.push(next);
    }
  }

  return path.flatMap((user, i) => {
    if (user.role !== "user") return [];
    const onPath = path[i + 1];
    const replies = repliesByLens(msgs, user.id, onPath);
    // A reply the person continued or forked from is theirs; otherwise Converge is the natural one to carry on from.
    const explicit = onPath && (i + 2 < path.length || onPath.id === at);
    const chosen = explicit ? onPath : (replies.find((r) => r.lens === "converge") ?? onPath ?? replies.at(-1) ?? null);
    return [{ user, replies, chosen }];
  });
}

export type Star = { msg: Msg; x: number; y: number };

/** Tidy top-down layout: leaves take the next free column, parents sit over their children. */
export function starMap(msgs: Msg[], gapX = 90, gapY = 100): Star[] {
  const kids = childMap(msgs);
  const ids = new Set(msgs.map((m) => m.id));
  const stars: Star[] = [];
  let column = 0;
  const place = (msg: Msg, depth: number): number => {
    const xs = (kids.get(msg.id) ?? []).map((k) => place(k, depth + 1));
    const x = xs.length ? (xs[0] + xs.at(-1)!) / 2 : column++ * gapX;
    stars.push({ msg, x, y: depth * gapY });
    return x;
  };
  for (const root of byAge(msgs)) if (!root.parentId || !ids.has(root.parentId)) place(root, 0);
  return stars;
}

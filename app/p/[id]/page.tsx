import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import Text from "@/components/chat/Text";
import { repliesByLens } from "@/components/chat/tree";
import { LENSES, type Msg } from "@/lib/contract";
import { db } from "@/lib/db";
import "../../chat/chat.css";

// Whoever has the link may read it, but search engines are asked to stay out.
export const metadata: Metadata = { title: "A shared prism · PRISM", robots: { index: false, follow: false } };

async function Shared({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const share = await db.share.findUnique({
    where: { id },
    include: {
      message: {
        include: { conversation: { select: { owner: true, messages: { orderBy: { createdAt: "asc" }, omit: { fileText: true } } } } },
      },
    },
  });
  if (!share) notFound();
  const { message } = share;
  const owner = await db.user.findUnique({ where: { id: message.conversation.owner }, select: { lensName: true, lensColor: true } });
  const all = message.conversation.messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })) as Msg[];
  const look = (lens: Msg["lens"]) =>
    lens === "custom" && owner?.lensName ? { name: owner.lensName, color: owner.lensColor } : LENSES[lens ?? "direct"];

  return (
    <>
      <p className="label mb-2 text-mute">Someone asked{message.file && ` · with ${message.file}`}</p>
      <h1 className="font-display mb-10 whitespace-pre-wrap text-4xl leading-[1.05] [overflow-wrap:anywhere] sm:text-6xl">{message.content}</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {repliesByLens(all, message.id).map((r) => (
          <article key={r.id} aria-label={look(r.lens).name} className={`border-t-2 bg-coal p-5 ${r.lens === "converge" ? "md:col-span-2" : ""}`} style={{ borderColor: look(r.lens).color }}>
            <h2 className="font-display mb-3 text-2xl leading-none" style={{ color: look(r.lens).color }}>{look(r.lens).name}</h2>
            <Text text={r.content} className="text-[15px]" />
          </article>
        ))}
      </div>
    </>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto min-h-dvh max-w-4xl px-5 py-8">
      <header className="mb-12 flex items-center justify-between">
        <Link href="/" className="font-display text-3xl">Prism</Link>
        <Link href="/signin" className="pill label">Ask your own</Link>
      </header>
      <Suspense fallback={<p className="label text-mute">Opening…</p>}>
        <Shared params={params} />
      </Suspense>
    </main>
  );
}

import { z } from "zod";
import { db } from "@/lib/db";
import { FILE_LIMIT } from "@/lib/files";
import { currentUser, signedOut } from "@/lib/session";

const Body = z.object({
  content: z.string().trim().min(1).max(4000),
  conversationId: z.uuid().optional(),
  parentId: z.uuid().nullish(),
  file: z.object({ name: z.string().min(1).max(120), text: z.string().min(1).max(FILE_LIMIT) }).optional(),
});

export async function POST(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Write a message of up to 4000 characters." }, { status: 400 });
  const { content, conversationId, parentId, file } = body.data;
  const user = await currentUser();
  if (!user) return signedOut();
  const owner = user.id;

  let id = conversationId;
  if (id) {
    const mine = await db.conversation.findFirst({ where: { id, owner } });
    if (!mine) return Response.json({ error: "Conversation not found." }, { status: 404 });
    if (parentId && !(await db.message.findFirst({ where: { id: parentId, conversationId: id } })))
      return Response.json({ error: "Parent message not found." }, { status: 404 });
    await db.conversation.update({ where: { id }, data: { updatedAt: new Date() } });
  } else {
    id = (await db.conversation.create({ data: { owner, title: content.slice(0, 60) } })).id;
  }

  const message = await db.message.create({
    data: { conversationId: id, parentId: conversationId ? (parentId ?? null) : null, role: "user", content, file: file?.name, fileText: file?.text },
    omit: { fileText: true },
  });
  return Response.json({ conversationId: id, message });
}

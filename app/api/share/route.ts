import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser, signedOut } from "@/lib/session";

const Body = z.object({ messageId: z.uuid() });

/** The signed-in person's own question, or nothing. */
async function mine(req: Request) {
  const user = await currentUser();
  if (!user) return signedOut();
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Bad request." }, { status: 400 });
  const found = await db.message.findFirst({ where: { id: body.data.messageId, role: "user", conversation: { owner: user.id } } });
  return found ? found.id : Response.json({ error: "Message not found." }, { status: 404 });
}

export async function POST(req: Request) {
  const messageId = await mine(req);
  if (typeof messageId !== "string") return messageId;
  const { id } = await db.share.upsert({ where: { messageId }, create: { messageId }, update: {} });
  return Response.json({ id });
}

export async function DELETE(req: Request) {
  const messageId = await mine(req);
  if (typeof messageId !== "string") return messageId;
  await db.share.deleteMany({ where: { messageId } });
  return new Response(null, { status: 204 });
}

import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser, signedOut } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };
const notFound = () => Response.json({ error: "Conversation not found." }, { status: 404 });

export async function GET(_req: Request, { params }: Ctx) {
  const user = await currentUser();
  if (!user) return signedOut();
  const found = await db.conversation.findFirst({
    where: { id: (await params).id, owner: user.id },
    select: { id: true, title: true, messages: { orderBy: { createdAt: "asc" }, omit: { fileText: true } } },
  });
  return found ? Response.json(found) : notFound();
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await currentUser();
  if (!user) return signedOut();
  const { count } = await db.conversation.deleteMany({ where: { id: (await params).id, owner: user.id } });
  return count ? new Response(null, { status: 204 }) : notFound();
}

const Rename = z.object({ title: z.string().trim().min(1).max(60) });

export async function PATCH(req: Request, { params }: Ctx) {
  const body = Rename.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Give it a name of up to 60 characters." }, { status: 400 });
  const user = await currentUser();
  if (!user) return signedOut();
  const { count } = await db.conversation.updateMany({ where: { id: (await params).id, owner: user.id }, data: body.data });
  return count ? new Response(null, { status: 204 }) : notFound();
}

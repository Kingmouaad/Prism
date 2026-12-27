import { db } from "@/lib/db";
import { currentUser, signedOut } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };
const notFound = () => Response.json({ error: "Conversation not found." }, { status: 404 });

export async function GET(_req: Request, { params }: Ctx) {
  const user = await currentUser();
  if (!user) return signedOut();
  const found = await db.conversation.findFirst({
    where: { id: (await params).id, owner: user.id },
    select: { id: true, title: true, messages: { orderBy: { createdAt: "asc" } } },
  });
  return found ? Response.json(found) : notFound();
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await currentUser();
  if (!user) return signedOut();
  const { count } = await db.conversation.deleteMany({ where: { id: (await params).id, owner: user.id } });
  return count ? new Response(null, { status: 204 }) : notFound();
}

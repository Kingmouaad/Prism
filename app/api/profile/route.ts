import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser, signedOut } from "@/lib/session";

const Body = z.object({ instructions: z.string().trim().max(600) });

export async function GET() {
  const user = await currentUser();
  if (!user) return signedOut();
  return Response.json({ instructions: user.instructions ?? "" });
}

export async function PATCH(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Keep it under 600 characters." }, { status: 400 });
  const user = await currentUser();
  if (!user) return signedOut();
  await db.user.update({ where: { id: user.id }, data: body.data });
  return new Response(null, { status: 204 });
}

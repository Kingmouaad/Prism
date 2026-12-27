import { z } from "zod";
import { LENS_COLORS } from "@/lib/contract";
import { db } from "@/lib/db";
import { currentUser, signedOut } from "@/lib/session";

const Body = z.object({
  instructions: z.string().trim().max(600),
  // An empty prompt means "no lens of my own".
  lens: z.object({ name: z.string().trim().max(20), color: z.enum(LENS_COLORS), prompt: z.string().trim().max(500) }),
});

export async function GET() {
  const user = await currentUser();
  if (!user) return signedOut();
  return Response.json({
    instructions: user.instructions ?? "",
    lens: { name: user.lensName ?? "", color: user.lensColor || LENS_COLORS[0], prompt: user.lensPrompt ?? "" },
  });
}

export async function PATCH(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Something there is too long." }, { status: 400 });
  const user = await currentUser();
  if (!user) return signedOut();
  const { instructions, lens } = body.data;
  if (lens.prompt && !lens.name) return Response.json({ error: "Give your lens a name." }, { status: 400 });
  await db.user.update({ where: { id: user.id }, data: { instructions, lensName: lens.name, lensColor: lens.color, lensPrompt: lens.prompt } });
  return new Response(null, { status: 204 });
}

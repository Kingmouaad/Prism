import { db } from "@/lib/db";
import { currentUser, signedOut } from "@/lib/session";

export async function GET() {
  const user = await currentUser();
  if (!user) return signedOut();
  return Response.json(
    await db.conversation.findMany({
      where: { owner: user.id },
      orderBy: { updatedAt: "desc" },
      take: 50,
      select: { id: true, title: true, updatedAt: true },
    }),
  );
}

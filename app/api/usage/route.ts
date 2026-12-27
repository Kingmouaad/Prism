import { currentUser, signedOut } from "@/lib/session";
import { usageOf } from "@/lib/usage";

export async function GET() {
  const user = await currentUser();
  return user ? Response.json(await usageOf(user)) : signedOut();
}

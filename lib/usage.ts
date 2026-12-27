import { db } from "./db";
import { PLANS, planOf, today } from "./plans";

export async function usageOf(user: { id: string; plan?: string | null }) {
  const plan = planOf(user.plan);
  const row = await db.usage.findUnique({ where: { userId_day: { userId: user.id, day: today() } } });
  return { plan, used: row?.count ?? 0, limit: PLANS[plan].daily };
}

/** Takes one answer from today's allowance. The check and the increment are one statement, so parallel calls cannot overshoot. */
export async function take(user: { id: string; plan?: string | null }) {
  const key = { userId: user.id, day: today() };
  await db.usage.createMany({ data: [key], skipDuplicates: true });
  const { count } = await db.usage.updateMany({
    where: { ...key, count: { lt: PLANS[planOf(user.plan)].daily } },
    data: { count: { increment: 1 } },
  });
  return count === 1;
}

/** Gives it back when the model never answered. */
export const refund = (userId: string) =>
  db.usage.updateMany({ where: { userId, day: today(), count: { gt: 0 } }, data: { count: { decrement: 1 } } });

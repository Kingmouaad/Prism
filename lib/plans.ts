// Daily answers per plan. A Refract costs four, Converge one.
// ponytail: payments are not wired; to move someone up, set User.plan in the database.
export const PLANS = {
  free: { name: "Free", daily: 20, blurb: "Try every lens." },
  plus: { name: "Plus", daily: 200, blurb: "For daily thinking." },
  pro: { name: "Pro", daily: 1000, blurb: "For heavy use." },
} as const;

export type Plan = keyof typeof PLANS;
export const planOf = (plan: string | null | undefined): Plan => (plan && Object.hasOwn(PLANS, plan) ? (plan as Plan) : "free");
export const today = (now = new Date()) => now.toISOString().slice(0, 10);

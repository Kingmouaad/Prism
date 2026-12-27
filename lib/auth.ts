import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "./db";

// ponytail: no email verification or password reset; both need an email sender. Add before real users.
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  // input: false, so nobody can sign up straight onto a paid plan.
  user: { additionalFields: { plan: { type: "string", defaultValue: "free", input: false } } },
});

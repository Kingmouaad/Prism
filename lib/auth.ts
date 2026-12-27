import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "./db";
import { emailOn, sendEmail } from "./email";

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: emailOn,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: emailOn
      ? ({ user, url }) => sendEmail(user.email, "Reset your PRISM password", "Choose a new password. The link works for one hour.", "Choose a password", url)
      : undefined,
  },
  emailVerification: emailOn
    ? {
        sendOnSignUp: true,
        sendOnSignIn: true,
        autoSignInAfterVerification: true,
        sendVerificationEmail: ({ user, url }) => sendEmail(user.email, "Confirm your email for PRISM", "One click and your account is ready.", "Confirm my email", url),
      }
    : undefined,
  // In the database, because serverless instances do not share memory and every email counts against a daily quota.
  rateLimit: { storage: "database" },
  // input: false, so nobody can sign up straight onto a paid plan.
  user: {
    additionalFields: {
      plan: { type: "string", defaultValue: "free", input: false },
      instructions: { type: "string", defaultValue: "", input: false },
      lensName: { type: "string", defaultValue: "", input: false },
      lensColor: { type: "string", defaultValue: "", input: false },
      lensPrompt: { type: "string", defaultValue: "", input: false },
    },
  },
});

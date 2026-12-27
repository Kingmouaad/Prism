import type { Metadata } from "next";
import SignIn from "@/components/SignIn";
import { emailOn } from "@/lib/email";
import "../chat/chat.css";

export const metadata: Metadata = { title: "Sign in · PRISM" };

export default function Page() {
  return <SignIn email={emailOn} />;
}

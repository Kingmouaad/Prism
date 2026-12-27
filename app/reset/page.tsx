import type { Metadata } from "next";
import SignIn from "@/components/SignIn";
import "../chat/chat.css";

export const metadata: Metadata = { title: "New password · PRISM", referrer: "no-referrer" };

export default function Page() {
  return <SignIn reset />;
}

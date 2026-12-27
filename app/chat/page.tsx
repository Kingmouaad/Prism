import type { Metadata } from "next";
import { Suspense } from "react";
import { preload } from "react-dom";
import Chat from "@/components/chat/Chat";
import "./chat.css";

export const metadata: Metadata = { title: "Chat · PRISM" };

export default function Page() {
  // The chat renders in the browser, so ask for its main picture before the script runs.
  preload("/art/hero.webp", { as: "image", fetchPriority: "high" });
  return (
    <Suspense>
      <Chat />
    </Suspense>
  );
}

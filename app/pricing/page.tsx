import type { Metadata } from "next";
import Pricing from "@/components/Pricing";
import "../chat/chat.css";

export const metadata: Metadata = { title: "Plans · PRISM", description: "What each PRISM plan includes and what it costs." };

export default function Page() {
  return <Pricing />;
}

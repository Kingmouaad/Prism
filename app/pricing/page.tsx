import type { Metadata } from "next";
import Pricing from "@/components/Pricing";
import "../chat/chat.css";

export const metadata: Metadata = { title: "Plans · PRISM" };

export default function Page() {
  return <Pricing />;
}

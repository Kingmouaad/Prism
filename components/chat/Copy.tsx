"use client";
import { useState } from "react";

export default function Copy({ text, className = "" }: { text: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        })
      }
      className={className}
    >
      {done ? "✓ Copied" : "⧉ Copy"}
    </button>
  );
}

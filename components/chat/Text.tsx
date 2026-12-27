import { memo, type ReactNode } from "react";
import Copy from "./Copy";

// Light formatting built from React nodes only, so model output can never become markup.
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\s][^*\n]*\*)/g).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part.startsWith("**")) return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`")) return <code key={i} className="rounded bg-coal px-1 font-mono text-[0.9em]">{part.slice(1, -1)}</code>;
    return <em key={i}>{part.slice(1, -1)}</em>;
  });
}

function Text({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`space-y-3 leading-relaxed [overflow-wrap:anywhere] ${className}`}>
      {text.trim().split("```").map((chunk, i) =>
        i % 2 ? (
          <div key={i} className="border-l border-line bg-coal">
            <div className="flex justify-end px-2">
              <Copy text={chunk.replace(/^[\w-]*\n/, "")} className="label min-h-8 px-1 text-mute hover:text-paper" />
            </div>
            <pre className="overflow-x-auto px-3 pb-3 font-mono text-xs">{chunk.replace(/^[\w-]*\n/, "")}</pre>
          </div>
        ) : (
          chunk.split(/\n{2,}/).filter((p) => p.trim()).map((p, j) => (
            <p key={`${i}-${j}`} className="whitespace-pre-wrap">
              {inline(p.trim().replace(/^#{1,6}\s+/gm, "").replace(/^\s*[-*]\s+/gm, "• "))}
            </p>
          ))
        ),
      )}
    </div>
  );
}

export default memo(Text);

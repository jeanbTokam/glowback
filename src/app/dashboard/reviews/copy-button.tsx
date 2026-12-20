"use client";
import { useState } from "react";

export function CopyButton({ targetName }: { targetName: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn-secondary btn-sm"
      onClick={(e) => {
        const form = (e.currentTarget as HTMLButtonElement).form;
        const el = form?.elements.namedItem(targetName) as HTMLTextAreaElement | null;
        if (!el) return;
        navigator.clipboard.writeText(el.value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

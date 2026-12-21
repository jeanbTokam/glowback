import { Fragment } from "react";

/**
 * A tiny, safe markdown renderer for problem statements and Claude's answers:
 * paragraphs, "- " lists, ``` fences, `code`, **bold** and _italic_. It never
 * renders raw HTML.
 */
function inline(text: string, key: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|_[^_\s][^_]*_)/g);
  return parts.map((part, i) => {
    const k = `${key}-${i}`;
    if (part.startsWith("`") && part.endsWith("`") && part.length > 1) return <code key={k}>{part.slice(1, -1)}</code>;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 3) return <strong key={k}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("_") && part.endsWith("_") && part.length > 2) return <em key={k}>{part.slice(1, -1)}</em>;
    return <Fragment key={k}>{part}</Fragment>;
  });
}

export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  const blocks: React.ReactNode[] = [];
  const segments = text.split(/```[a-zA-Z]*\n?/);
  segments.forEach((segment, si) => {
    if (si % 2 === 1) {
      blocks.push(
        <pre key={`pre-${si}`}>
          <code>{segment.replace(/\n$/, "")}</code>
        </pre>,
      );
      return;
    }
    segment
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean)
      .forEach((para, pi) => {
        const lines = para.split("\n");
        const key = `${si}-${pi}`;
        if (lines.every((l) => /^\s*[-*] /.test(l))) {
          blocks.push(
            <ul key={key}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\s*[-*] /, ""), `${key}-${li}`)}</li>
              ))}
            </ul>,
          );
        } else {
          blocks.push(
            <p key={key}>
              {lines.map((l, li) => (
                <Fragment key={li}>
                  {li > 0 && <br />}
                  {inline(l, `${key}-${li}`)}
                </Fragment>
              ))}
            </p>,
          );
        }
      });
  });
  return <div className={`md ${className}`}>{blocks}</div>;
}

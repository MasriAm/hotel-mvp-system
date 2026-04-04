"use client";

/**
 * D1 - DESCRIBE: Escapes regex metacharacters in `s` so it can be embedded safely inside `new RegExp`.
 * D2 - DECIDE: Staff may search for emails with dots or plus signs; we must not treat them as regex operators.
 * D3 - DESIGN: Mirrors common `escapeRegExp` tables; used only for literal substring highlighting.
 */
function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * D1 - DESCRIBE: Renders `text` with every case-insensitive occurrence of `query` wrapped in a high-contrast mark.
 * D2 - DECIDE: Global search results must show why a row matched without reading the whole string aloud.
 * D3 - DESIGN: Client-only; splits on a case-insensitive capture group; empty `query` returns plain text.
 */
export function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, "gi"));
  const qLower = q.toLowerCase();
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === qLower ? (
          <mark
            key={i}
            className="rounded bg-indigo-200 px-0.5 font-medium text-indigo-950 ring-1 ring-indigo-300/40 transition-all duration-200"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

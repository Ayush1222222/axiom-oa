"use client";

import React from "react";

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const part = match[0];
    if (part.startsWith("**") && part.endsWith("**")) {
      tokens.push(
        <strong key={key++} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    } else if (part.startsWith("`") && part.endsWith("`")) {
      tokens.push(
        <code
          key={key++}
          className="rounded bg-[#58C4DD]/12 px-1.5 py-0.5 font-mono text-[12px] text-[#8AE0F5]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + part.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function MarkdownView({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      elements.push(
        <pre
          key={key++}
          className="overflow-x-auto rounded-xl border border-white/10 bg-[#060913] p-3.5 font-mono text-xs leading-relaxed text-[#58C4DD]"
        >
          {codeLines.join("\n")}
        </pre>
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      elements.push(
        <h4
          key={key++}
          className="pt-2 font-display text-xs font-bold uppercase tracking-wider text-[#F5C451]"
        >
          {trimmed.slice(4)}
        </h4>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith("## ")) {
      elements.push(
        <h3
          key={key++}
          className="border-b border-white/10 pb-1 pt-2 font-display text-sm font-bold text-[#58C4DD]"
        >
          {trimmed.slice(3)}
        </h3>
      );
      i++;
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      elements.push(
        <ul key={key++} className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      elements.push(
        <ol
          key={key++}
          className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph
    elements.push(
      <p key={key++} className="text-sm leading-relaxed text-slate-200">
        {renderInline(trimmed)}
      </p>
    );
    i++;
  }

  return <div className="space-y-3">{elements}</div>;
}

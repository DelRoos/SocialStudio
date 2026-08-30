"use client";
import React from "react";

// Rendu markdown léger sans dépendance externe.
// Supporte :
//   - Paragraphes (double saut de ligne)
//   - Listes  `-` `*` `•` en début de ligne
//   - Listes numérotées `1. ` `2. ` ...
//   - **gras**, *italique*, `code`, ~~barré~~
//   - Titres # ## ###
//   - Liens [texte](url)

export function MarkdownText({ children, className = "" }: { children: string; className?: string }) {
  const blocks = parseBlocks(children.trim());
  return (
    <div className={`space-y-2 leading-relaxed ${className}`}>
      {blocks.map((b, i) => renderBlock(b, i))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────

type Block =
  | { type: "heading"; level: 1 | 2 | 3; content: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "paragraph"; content: string };

function parseBlocks(text: string): Block[] {
  const lines = text.split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Skip empty
    if (!line.trim()) {
      i++;
      continue;
    }

    // Heading
    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length as 1 | 2 | 3,
        content: headingMatch[2],
      });
      i++;
      continue;
    }

    // Unordered list
    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, ""));
        i++;
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "list", ordered: true, items });
      continue;
    }

    // Paragraph (consecutive non-empty lines)
    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3})\s+/.test(lines[i]) &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paragraphLines.push(lines[i]);
      i++;
    }
    if (paragraphLines.length) {
      blocks.push({ type: "paragraph", content: paragraphLines.join("\n") });
    }
  }
  return blocks;
}

function renderBlock(block: Block, key: number): React.ReactNode {
  if (block.type === "heading") {
    const size = block.level === 1 ? "text-[14px]" : block.level === 2 ? "text-[13px]" : "text-[12px]";
    return (
      <div key={key} className={`font-bold text-text-primary ${size}`}>
        {renderInline(block.content)}
      </div>
    );
  }
  if (block.type === "list") {
    if (block.ordered) {
      return (
        <ol key={key} className="list-decimal pl-5 space-y-1">
          {block.items.map((it, i) => (
            <li key={i}>{renderInline(it)}</li>
          ))}
        </ol>
      );
    }
    return (
      <ul key={key} className="list-disc pl-5 space-y-1">
        {block.items.map((it, i) => (
          <li key={i}>{renderInline(it)}</li>
        ))}
      </ul>
    );
  }
  // Paragraph
  return (
    <p key={key} className="m-0 whitespace-pre-wrap">
      {renderInline(block.content)}
    </p>
  );
}

// Split inline tokens by ** ** / * * / ` ` / ~~ ~~ / [text](url) — non-greedy
function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(\*\*[^*\n]+?\*\*|\*[^*\n]+?\*|`[^`\n]+?`|~~[^~\n]+?~~|\[[^\]\n]+?\]\([^)\n]+?\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key++} className="text-text-primary font-bold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("~~") && token.endsWith("~~")) {
      nodes.push(
        <span key={key++} className="line-through text-text-muted">
          {token.slice(2, -2)}
        </span>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key++}
          className="text-accent-cyan bg-bg-base border border-border-subtle rounded px-1 py-0.5 font-mono text-[0.9em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        nodes.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noreferrer"
            className="text-accent-cyan underline hover:no-underline"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

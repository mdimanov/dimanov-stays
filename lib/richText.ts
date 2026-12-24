// Tiny Markdown subset for the check-in texts, so formatting stays plain text in the database:
//   # / ## / ###  headings,  - list item,  **bold**,  *italic*
// Everything is parsed into data and rendered by React or escaped HTML, never as raw HTML.

export type Inline = { text: string; bold?: boolean; italic?: boolean };

export type Block =
  | { type: "heading"; level: 1 | 2 | 3; content: Inline[] }
  | { type: "list"; items: Inline[][] }
  | { type: "paragraph"; lines: Inline[][] };

const INLINE_PATTERN = /\*\*(.+?)\*\*|\*(.+?)\*/g;

export function parseInline(line: string): Inline[] {
  const result: Inline[] = [];
  let last = 0;

  for (const match of line.matchAll(INLINE_PATTERN)) {
    if (match.index > last)
      result.push({ text: line.slice(last, match.index) });
    result.push(
      match[1] !== undefined
        ? { text: match[1], bold: true }
        : { text: match[2], italic: true },
    );
    last = match.index + match[0].length;
  }
  if (last < line.length) result.push({ text: line.slice(last) });
  return result;
}

export function parseRichText(value: string): Block[] {
  const blocks: Block[] = [];
  // A blank line ends the current paragraph or list
  let open = false;

  for (const rawLine of value.split(/\r?\n/)) {
    const line = rawLine.trimEnd();

    if (line.trim() === "") {
      open = false;
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1].length as 1 | 2 | 3,
        content: parseInline(heading[2]),
      });
      open = false;
      continue;
    }

    const last = blocks[blocks.length - 1];
    const item = /^-\s+(.*)$/.exec(line);
    if (item) {
      if (open && last?.type === "list") last.items.push(parseInline(item[1]));
      else blocks.push({ type: "list", items: [parseInline(item[1])] });
      open = true;
      continue;
    }

    if (open && last?.type === "paragraph") {
      last.lines.push(parseInline(line));
    } else {
      blocks.push({ type: "paragraph", lines: [parseInline(line)] });
    }
    open = true;
  }

  return blocks;
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const inlineToHtml = (parts: Inline[]) =>
  parts
    .map((p) => {
      const text = escapeHtml(p.text);
      if (p.bold) return `<strong>${text}</strong>`;
      if (p.italic) return `<em>${text}</em>`;
      return text;
    })
    .join("");

const inlineToPlain = (parts: Inline[]) => parts.map((p) => p.text).join("");

const HEADING_SIZES = { 1: 20, 2: 17, 3: 15 } as const;

// Inline-styled HTML for emails
export function richTextToHtml(value: string): string {
  return parseRichText(value)
    .map((block) => {
      if (block.type === "heading") {
        return `<div style="font-size:${HEADING_SIZES[block.level]}px;font-weight:700;color:#111827;margin:8px 0 4px;">${inlineToHtml(block.content)}</div>`;
      }
      if (block.type === "list") {
        return `<ul style="margin:4px 0;padding-left:20px;">${block.items
          .map((item) => `<li>${inlineToHtml(item)}</li>`)
          .join("")}</ul>`;
      }
      return `<div style="margin:4px 0;">${block.lines.map(inlineToHtml).join("<br>")}</div>`;
    })
    .join("");
}

// Plain text without any markers, for the text part of emails
export function richTextToPlain(value: string): string {
  return parseRichText(value)
    .map((block) => {
      if (block.type === "heading") return inlineToPlain(block.content);
      if (block.type === "list") {
        return block.items.map((item) => `- ${inlineToPlain(item)}`).join("\n");
      }
      return block.lines.map(inlineToPlain).join("\n");
    })
    .join("\n\n");
}

import { parseRichText, type Inline } from "@/lib/richText";

const HEADING_CLASSES = {
  1: "text-xl font-bold text-foreground",
  2: "text-lg font-semibold text-foreground",
  3: "text-base font-semibold text-foreground",
} as const;

function Inlines({ parts }: { parts: Inline[] }) {
  return parts.map((p, i) => {
    if (p.bold) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {p.text}
        </strong>
      );
    }
    if (p.italic) return <em key={i}>{p.text}</em>;
    return p.text;
  });
}

// Renders the check-in Markdown subset as React elements (no raw HTML)
export default function RichText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className}`}>
      {parseRichText(text).map((block, i) => {
        if (block.type === "heading") {
          return (
            <p key={i} className={HEADING_CLASSES[block.level]}>
              <Inlines parts={block.content} />
            </p>
          );
        }
        if (block.type === "list") {
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {block.items.map((item, j) => (
                <li key={j}>
                  <Inlines parts={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i}>
            {block.lines.map((line, j) => (
              <span key={j}>
                {j > 0 && <br />}
                <Inlines parts={line} />
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/** Renders a help article's light-structured text (paragraphs, "- " bullets, "## " headings). */
export function HelpBody({ body }: { body: string }) {
  const blocks = body.trim().split(/\n\s*\n/);
  return (
    <div className="space-y-4 text-[15px] leading-7 text-ink-muted">
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        return (
          <div key={i} className="space-y-3">
            {groupLines(lines).map((g, j) =>
              g.kind === "list" ? (
                <ul key={j} className="list-disc space-y-1.5 pl-5 marker:text-brand">{g.items.map((item) => <li key={item}>{item}</li>)}</ul>
              ) : g.kind === "heading" ? (
                <h2 key={j} className="pt-2 text-lg font-medium text-ink">{g.text}</h2>
              ) : (
                <p key={j}>{g.text}</p>
              ),
            )}
          </div>
        );
      })}
    </div>
  );
}

type Group = { kind: "list"; items: string[] } | { kind: "heading" | "text"; text: string };

function groupLines(lines: string[]): Group[] {
  const out: Group[] = [];
  for (const line of lines) {
    if (line.startsWith("- ")) {
      const last = out.at(-1);
      if (last?.kind === "list") last.items.push(line.slice(2));
      else out.push({ kind: "list", items: [line.slice(2)] });
    } else if (line.startsWith("## ")) out.push({ kind: "heading", text: line.slice(3) });
    else if (line.trim()) {
      const last = out.at(-1);
      if (last?.kind === "text") last.text += ` ${line}`;
      else out.push({ kind: "text", text: line });
    }
  }
  return out;
}

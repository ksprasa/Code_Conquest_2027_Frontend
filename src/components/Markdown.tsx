// Tiny Markdown renderer for editable content files (src/content/*.md).
// Builds React elements directly (no innerHTML), so content can't inject HTML.
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";

export type Heading = { id: string; text: string };

export const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|\[(.+?)\]\((.+?)\)/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) out.push(<b key={k++}>{inline(m[1])}</b>);
    else if (m[2] !== undefined) out.push(<em key={k++}>{inline(m[2])}</em>);
    else if (m[3] !== undefined) out.push(<code key={k++}>{m[3]}</code>);
    else {
      const href = /^(https?:|mailto:|\/|#)/.test(m[5]) ? m[5] : "#";
      out.push(href.startsWith("/") && !href.startsWith("//")
        ? <Link key={k++} to={href}>{inline(m[4])}</Link>
        : <a key={k++} href={href}>{inline(m[4])}</a>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export type ParsedDoc = { title?: string; subtitle?: string; headings: Heading[]; body: string };

/** Splits off the "# Title" line and the paragraph after it, and lists "## " headings. */
export function parseDoc(src: string): ParsedDoc {
  const text = src.replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n").trim();
  let body = text, title: string | undefined, subtitle: string | undefined;
  const t = body.match(/^# (.+)\n*/);
  if (t) {
    title = t[1].trim();
    body = body.slice(t[0].length);
    const p = body.match(/^(?!#|- |\d+\. |\{\{|```|> |\|)([^\n]+(?:\n(?!\n)[^\n]+)*)\n*/);
    if (p) { subtitle = p[1].replace(/\n/g, " "); body = body.slice(p[0].length); }
  }
  const headings = [...body.matchAll(/^## (.+)$/gm)].map((h) => ({ id: slug(h[1]), text: h[1].trim() }));
  return { title, subtitle, headings, body };
}

/** Block directives: {{name}} or {{name:argument}} on a line of their own. */
export type BlockRenderer = Record<string, ReactNode> | ((name: string, arg: string) => ReactNode);

const BLOCK_START = /^(#{2,3} |- |\* |\d+\. |\{\{|```|> |\|)/;

export default function Markdown({ source, blocks = {} }: { source: string; blocks?: BlockRenderer }) {
  const lines = source.split("\n");
  const out: ReactNode[] = [];
  let i = 0, k = 0;
  while (i < lines.length) {
    const line = lines[i].trimEnd();
    if (!line.trim()) { i++; continue; }
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^(#{2,3}) (.+)/))) {
      const Tag = m[1].length === 2 ? "h2" : "h3";
      out.push(<Tag key={k++} id={slug(m[2])}>{inline(m[2].trim())}</Tag>);
      i++;
    } else if ((m = line.match(/^\{\{([\w-]+)(?::(.*))?\}\}$/))) {
      const node = typeof blocks === "function" ? blocks(m[1], (m[2] ?? "").trim()) : blocks[m[1]];
      out.push(<Fragment key={k++}>{node ?? null}</Fragment>);
      i++;
    } else if (line.startsWith("```")) {
      const lang = line.slice(3).trim(), code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
      i++;
      out.push(<pre key={k++} className="code" data-lang={lang || undefined}><code>{code.join("\n")}</code></pre>);
    } else if (line.startsWith("> ")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].startsWith("> ")) quote.push(lines[i++].slice(2).trim());
      const text = quote.join(" ");
      const kind = /^\*\*(tip|note|warning)[:.]?\*\*/i.exec(text)?.[1].toLowerCase() ?? "note";
      out.push(<div key={k++} className={`callout callout-${kind}`}>{inline(text)}</div>);
    } else if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        const cells = lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      const [head, ...body] = rows;
      out.push(
        <div key={k++} className="table-wrap">
          <table className="table">
            <thead><tr>{head.map((c, j) => <th key={j}>{inline(c)}</th>)}</tr></thead>
            <tbody>{body.map((r, j) => <tr key={j}>{r.map((c, n) => <td key={n}>{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
    } else if (/^(- |\* |\d+\. )/.test(line)) {
      const ordered = /^\d+\. /.test(line);
      const items: string[] = [];
      while (i < lines.length && /^(- |\* |\d+\. )/.test(lines[i])) {
        items.push(lines[i].replace(/^(- |\* |\d+\. )/, ""));
        i++;
      }
      const List = ordered ? "ol" : "ul";
      out.push(<List key={k++}>{items.map((it, j) => <li key={j}>{inline(it)}</li>)}</List>);
    } else {
      const para: string[] = [];
      while (i < lines.length && lines[i].trim() && !BLOCK_START.test(lines[i])) {
        para.push(lines[i].trim());
        i++;
      }
      out.push(<p key={k++}>{inline(para.join(" "))}</p>);
    }
  }
  return <>{out}</>;
}

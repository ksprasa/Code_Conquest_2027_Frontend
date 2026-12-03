/**
 * Docs pages for /rules. Each page is a Markdown file in this folder:
 *   # Title
 *   One-paragraph subtitle.
 *   ## Sections ...            (also listed under "On this page")
 *   {{demo:name}}              animated clip from src/replay/demos.ts
 *   {{match:caption}}          the recorded example game (public/demo/hero.json)
 *   > **Tip:** / **Note:** / **Warning:** ...   callouts;  | tables |;  ``` code ```
 * Add a page: create the .md file, then list its slug in DOC_GROUPS below.
 */
import { parseDoc, type Heading } from "../../components/Markdown";

const files = import.meta.glob("./*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export const DOC_GROUPS: { title: string; pages: string[] }[] = [
  { title: "Intro", pages: ["overview", "quickstart"] },
  {
    title: "Game rules",
    pages: ["the-map", "rovers", "movement", "mining", "transfers", "oil", "portals", "mines", "combat", "vaults-and-raids", "vision", "upgrades"],
  },
  { title: "Tools", pages: ["cli", "vscode"] },
  { title: "Competing", pages: ["submitting", "format", "conduct"] },
  { title: "Advanced", pages: ["turn-order", "bot-api", "limits", "config"] },
];

export interface DocPage {
  slug: string; group: string; title: string; subtitle?: string; body: string; headings: Heading[]; search: string;
}

export const DOCS: DocPage[] = DOC_GROUPS.flatMap((g) =>
  g.pages.map((slug) => {
    const src = files[`./${slug}.md`];
    if (src === undefined) throw new Error(`docs: missing ${slug}.md`);
    const d = parseDoc(src);
    const plain = `${d.title ?? slug} ${d.subtitle ?? ""} ${d.body}`
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")          // [text](link) -> text
      .replace(/\{\{[^}]*\}\}|[`*#>|[\]()]/g, " ")
      .replace(/\s+/g, " ");
    return { slug, group: g.title, title: d.title ?? slug, subtitle: d.subtitle, body: d.body, headings: d.headings, search: plain };
  }),
);

export const docBySlug = (slug: string) => DOCS.find((d) => d.slug === slug);

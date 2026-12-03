/**
 * /rules and /rules/:slug: the game docs. Content lives in src/content/docs/*.md (see index.ts there).
 * Sidebar groups, Ctrl/Cmd+K search, "On this page" links, prev/next pager, animated rule clips.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Markdown, { inline } from "../components/Markdown";
import MiniReplay from "../components/MiniReplay";
import { DOC_GROUPS, DOCS, docBySlug } from "../content/docs";
import { DEMOS } from "../replay/demos";
import { useHeroReplay } from "../replay/hero";
import NotFound from "./NotFound";

function Demo({ name }: { name: string }) {
  const demo = useMemo(() => DEMOS[name]?.(), [name]);
  if (!demo) return <p className="callout callout-warning">Unknown demo “{name}”.</p>;
  return <MiniReplay replay={demo.replay} notes={demo.notes} fog={demo.fog ?? null} className="mini-doc" />;
}

function Match({ caption }: { caption: string }) {
  const replay = useHeroReplay();
  if (!replay) return <div className="mini mini-doc mini-loading" aria-busy="true" />;
  return <MiniReplay replay={replay} caption={caption} tps={7} from={10} maxCell={30} className="mini-doc" />;
}

function blocks(name: string, arg: string): ReactNode {
  if (name === "demo") return <Demo name={arg} />;
  if (name === "match") return <Match caption={arg} />;
  return null;
}

function Search() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); ref.current?.focus(); setOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return DOCS.map((d) => {
      const inTitle = d.title.toLowerCase().includes(t);
      const at = d.search.toLowerCase().indexOf(t);
      if (!inTitle && at < 0) return null;
      const s = Math.max(0, at - 40);
      const snippet = at >= 0 ? (s > 0 ? "…" : "") + d.search.slice(s, at + t.length + 60) + "…" : d.subtitle ?? "";
      return { d, score: inTitle ? 0 : 1, snippet };
    }).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => a.score - b.score).slice(0, 8);
  }, [q]);

  const go = (slug: string) => { navigate(`/rules/${slug}`); setQ(""); setOpen(false); ref.current?.blur(); };

  return (
    <div className="docs-search">
      <input
        ref={ref}
        value={q}
        placeholder="Search docs…"
        aria-label="Search docs"
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && results[0]) go(results[0].d.slug);
          if (e.key === "Escape") { setQ(""); ref.current?.blur(); }
        }}
      />
      <kbd>Ctrl K</kbd>
      {open && q.trim() && (
        <div className="docs-results" role="listbox">
          {results.length === 0 ? <div className="docs-noresult">No matches for “{q}”.</div> : results.map(({ d, snippet }) => (
            <button key={d.slug} role="option" onMouseDown={(e) => e.preventDefault()} onClick={() => go(d.slug)}>
              <span className="docs-result-title">{d.title}<small>{d.group}</small></span>
              <span className="docs-result-snippet">{snippet}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Docs() {
  const { slug = "overview" } = useParams();
  const doc = docBySlug(slug);
  const idx = DOCS.findIndex((d) => d.slug === slug);
  const [active, setActive] = useState<string | null>(null);

  // highlight the section being read in "On this page"
  useEffect(() => {
    if (!doc) return;
    const els = doc.headings.map((h) => document.getElementById(h.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActive(vis[0].target.id);
    }, { rootMargin: "-80px 0px -60% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [doc]);

  useEffect(() => { if (doc) document.title = `${doc.title} · Code Conquest docs`; }, [doc]);

  if (!doc) return <NotFound />;
  const prev = DOCS[idx - 1], next = DOCS[idx + 1];

  const nav = (
    <nav className="docs-nav" aria-label="Docs">
      {DOC_GROUPS.map((g) => (
        <div key={g.title} className="docs-group">
          <div className="docs-group-title">{g.title}</div>
          {g.pages.map((s) => {
            const d = docBySlug(s)!;
            const on = s === slug;
            return (
              <div key={s}>
                <Link to={`/rules/${s}`} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>{d.title}</Link>
                {on && d.headings.length > 0 && (
                  <div className="docs-sub">
                    {d.headings.map((h) => <a key={h.id} href={`#${h.id}`} className={active === h.id ? "on" : ""}>{h.text}</a>)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="container page docs">
      <aside className="docs-side">
        <Search />
        <details className="docs-menu">
          <summary>{doc.group} · {doc.title}</summary>
          {nav}
        </details>
        <div className="docs-nav-wide">{nav}</div>
      </aside>

      <article className="docs-main" key={slug}>
        <div className="docs-kicker">{doc.group}</div>
        <h1>{doc.title}</h1>
        {doc.subtitle && <p className="docs-lead">{inline(doc.subtitle)}</p>}
        <div className="prose">
          <Markdown source={doc.body} blocks={blocks} />
        </div>
        <div className="docs-pager">
          {prev ? <Link to={`/rules/${prev.slug}`} className="prev"><small>Previous</small>{prev.title}</Link> : <span />}
          {next ? <Link to={`/rules/${next.slug}`} className="next"><small>Next</small>{next.title}</Link> : <span />}
        </div>
      </article>

      {doc.headings.length > 1 && (
        <aside className="docs-toc">
          <div className="docs-group-title">On this page</div>
          {doc.headings.map((h) => <a key={h.id} href={`#${h.id}`} className={active === h.id ? "on" : ""}>{h.text}</a>)}
        </aside>
      )}
    </div>
  );
}

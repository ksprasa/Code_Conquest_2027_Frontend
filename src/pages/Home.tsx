import { useMemo } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import { REGISTRATIONS_OPEN } from "../flags";
import HeroBackdrop from "../components/HeroBackdrop";
import MiniReplay from "../components/MiniReplay";
import { Card, Loading } from "../components/ui";
import { formatDate, useAsync } from "../hooks";
import { DEMOS } from "../replay/demos";
import { useHeroReplay } from "../replay/hero";

const FACTS: [string, string][] = [
  ["1v1", "ranked prelims"],
  ["FFA", "free-for-all finals"],
  ["2–3", "people per team"],
];

const SHOWCASE: { demo: string; title: string; text: string; to: string }[] = [
  { demo: "transfer", title: "Build supply chains", text: "Miners hand ore to carriers and never leave the rich ground.", to: "/rules/transfers" },
  { demo: "portals", title: "Find the shortcuts", text: "Portals link distant corners, but you can't see where until you go.", to: "/rules/portals" },
  { demo: "combat", title: "Make conflict pay", text: "Every kill earns a bounty and drops cargo for anyone to grab.", to: "/rules/combat" },
];

function ShowcaseClip({ name }: { name: string }) {
  const d = useMemo(() => DEMOS[name](), [name]);
  return <MiniReplay replay={d.replay} notes={d.notes} fog={d.fog ?? null} controls={false} tps={2.6} className="mini-card" />;
}

export default function Home() {
  const { data: news, loading } = useAsync(() => api.announcements.list());
  const hero = useHeroReplay();

  return (
    <>
      <section className="hero hero-live">
        <HeroBackdrop />
        <div className="container hero-inner">
          <div className="hero-copy">
            <img className="hero-logo rise" src="/logo-white.png" alt="Shaastra 2027" />
            <span className="eyebrow rise" style={{ animationDelay: "60ms" }}>Bot programming competition · 2027</span>
            <h1 className="hero-title">
              <span className="rise" style={{ animationDelay: "120ms" }}>Write the code.</span>{" "}
              <span className="rise" style={{ animationDelay: "220ms" }}><span className="text-glow">Command</span> the rovers.</span>{" "}
              <span className="rise" style={{ animationDelay: "320ms" }}><span className="text-glow">Conquer</span> the map.</span>
            </h1>
            <p className="hero-lead rise" style={{ animationDelay: "420ms" }}>
              One program, a fleet of rovers. Explore the map, outthink your rivals and bank more than anyone else.
            </p>
            <div className="hero-cta rise" style={{ animationDelay: "520ms" }}>
              {REGISTRATIONS_OPEN
                ? <Link to="/signup" className="btn btn-primary btn-glow">Join the competition</Link>
                : <Link to="/viewer" className="btn btn-primary btn-glow">Watch a replay</Link>}
              <Link to="/rules" className="btn btn-hero-ghost">Read the rules</Link>
              <a href="/downloads/code-conquest-starter-kit.zip" download className="btn btn-hero-ghost">Download the starter kit</a>
            </div>
            <div className="hero-facts rise" style={{ animationDelay: "620ms" }}>
              {FACTS.map(([n, l]) => <div key={l}><strong>{n}</strong><span>{l}</span></div>)}
            </div>
          </div>
          <div className="hero-match rise" style={{ animationDelay: "300ms" }}>
            <div className="hero-match-frame">
              <span className="hero-live-badge"><i /> Replay</span>
              {hero
                ? <MiniReplay replay={hero} controls={false} tps={6} from={20} maxCell={20} className="mini-hero" />
                : <div className="hero-match-loading" />}
            </div>
            <p className="hero-match-caption">A real 1v1 game: miners and carriers (Forge) against raiders.</p>
          </div>
        </div>
      </section>

      <section className="container section home-steps">
        {[
          ["1", "Build a team", "Sign up and register a team of 2–3. Every team starts with an Elo rating of 1200."],
          ["2", "Write a bot", "One program reads the map every turn and commands all your rovers. Any language that runs from a command line."],
          ["3", "Climb the ladder", "Ranked 1v1 prelims pair you by Elo. The best teams meet in a free-for-all final."],
        ].map(([n, t, d], i) => (
          <div key={n} className="home-step" style={{ animationDelay: `${i * 90}ms` }}>
            <span className="home-step-n">{n}</span>
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </section>

      <section className="container section">
        <div className="home-showcase-head">
          <h2>The rules, in motion</h2>
          <Link to="/rules" className="link">All rules →</Link>
        </div>
        <div className="grid-3 home-showcase">
          {SHOWCASE.map((s) => (
            <Link key={s.demo} to={s.to} className="showcase-card">
              <ShowcaseClip name={s.demo} />
              <div className="showcase-text">
                <strong>{s.title}</strong>
                <span>{s.text}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <Card title="Announcements">
          {loading ? <Loading /> : (
            <ul className="news">
              {news?.map((a) => (
                <li key={a.id}>
                  <strong>{a.title}</strong>
                  <span className="muted small">{formatDate(a.postedAt)}</span>
                  <p>{a.body}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}

/**
 * Animated viewer for an engine replay (format: src/replay/replay.ts, drawing: src/replay/draw.ts).
 * Used by the /viewer upload page; MatchReplay can render it once the backend serves replays.
 * The stage is always dark (game look), independent of the site theme.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { C, paintRover, PLAYER_COLORS, Renderer, shapePath } from "../replay/draw";
import { CLASS_SHORT, Replay, ReplayEvent, ReplayIndex, UP_NAMES } from "../replay/replay";

const SPEEDS = [
  { label: "0.5×", tps: 2.5 }, { label: "1×", tps: 5 }, { label: "2×", tps: 10 }, { label: "4×", tps: 20 }, { label: "8×", tps: 40 },
];

export default function ReplayViewer({ replay, initialTurn = 0 }: { replay: Replay; initialTurn?: number }) {
  const ix = useMemo(() => new ReplayIndex(replay), [replay]);
  const renderer = useMemo(() => new Renderer(ix), [ix]);
  const last = replay.turns.length - 1;
  const W = replay.width, H = replay.height;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const posRef = useRef(0);
  const [turn, setTurn] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(10);
  const [fog, setFog] = useState<number | null>(null);
  const [showHazards, setShowHazards] = useState(true);
  const [cs, setCs] = useState(16);
  const [hover, setHover] = useState<{ x: number; y: number; px: number; py: number } | null>(null);
  const [bannerClosed, setBannerClosed] = useState(false);

  // reset when a new replay is loaded
  useEffect(() => {
    const t = Math.max(0, Math.min(replay.turns.length - 1, Math.floor(initialTurn) || 0));
    posRef.current = t; setTurn(t); setPlaying(false); setFog(null); setBannerClosed(false);
  }, [replay]); // eslint-disable-line react-hooks/exhaustive-deps

  // cell size follows the container width
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setCs(Math.max(6, Math.min(30, Math.floor(e.contentRect.width / W)))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [W]);

  const draw = useCallback(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    const pw = Math.round(W * cs * dpr), ph = Math.round(H * cs * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const ctx = cv.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderer.draw(ctx, posRef.current, cs, dpr, { fog, showHazards });
  }, [renderer, W, H, cs, fog, showHazards]);

  const seek = useCallback((t: number) => {
    posRef.current = Math.max(0, Math.min(last, t));
    setTurn(Math.floor(posRef.current));
    draw();
  }, [last, draw]);

  // animation loop
  useEffect(() => {
    if (!playing) { draw(); return; }
    if (posRef.current >= last) posRef.current = 0;
    setBannerClosed(false);
    let raf = 0, prevTs: number | null = null;
    const tick = (ts: number) => {
      // rAF timestamps can be slightly behind performance.now(); never step backwards
      const dt = prevTs === null ? 0 : Math.max(0, ts - prevTs) / 1000;
      prevTs = ts;
      posRef.current = Math.max(0, Math.min(last, posRef.current + dt * speed));
      setTurn(Math.floor(posRef.current));
      draw();
      if (posRef.current >= last) { setPlaying(false); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, draw, last]);

  const step = useCallback((d: number) => {
    setPlaying(false);
    seek(d < 0 ? Math.ceil(posRef.current) - 1 : Math.floor(posRef.current) + 1);
  }, [seek]);

  // keyboard: space play/pause, ←/→ step, Home/End jump
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if ((t.tagName === "INPUT" && (t as HTMLInputElement).type !== "range") || t.tagName === "SELECT" || t.tagName === "TEXTAREA") return;
      if (e.key === " ") { e.preventDefault(); setPlaying((p) => !p); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      else if (e.key === "Home") seek(0);
      else if (e.key === "End") seek(last);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [seek, step, last]);

  const T = replay.turns[turn];
  const ended = turn === last;
  const winner = replay.result.winner;

  const onMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - b.left) / b.width) * W), y = Math.floor(((e.clientY - b.top) / b.height) * H);
    setHover(x >= 0 && y >= 0 && x < W && y < H ? { x, y, px: e.clientX - b.left, py: e.clientY - b.top } : null);
  };

  return (
    <div className="cc-stage">
      <Scoreboard replay={replay} turn={turn} ended={ended} />

      <div className="cc-main">
        <div className="cc-board-col">
          <div ref={wrapRef} className="cc-board">
            <div className="cc-board-frame" style={{ width: W * cs, height: H * cs }}>
              <canvas
                ref={canvasRef}
                style={{ width: W * cs, height: H * cs }}
                onMouseMove={onMove}
                onMouseLeave={() => setHover(null)}
                aria-label={`Game board, turn ${T.t}`}
              />
              <div className="cc-turn-badge">
                <span>TURN</span><strong>{String(T.t).padStart(String(last).length, "0")}</strong><span>/ {last}</span>
              </div>
              {fog !== null && (
                <div className="cc-vision-badge" style={{ borderColor: PLAYER_COLORS[fog] }}>
                  <Emblem p={fog} size={12} /> p{fog}'s vision
                </div>
              )}
              {hover && <TileTooltip replay={replay} ix={ix} turn={turn} fog={fog} {...hover} boardW={W * cs} />}
              {ended && !playing && !bannerClosed && (
                <div className="cc-banner" role="dialog" aria-label="Match result">
                  <div className="cc-banner-card" style={{ ["--pc" as string]: winner >= 0 ? PLAYER_COLORS[winner] : "#aab4c8" }}>
                    <div className="cc-banner-kicker">{winner >= 0 ? "VICTORY" : "DRAW"}</div>
                    {winner >= 0 && <div className="cc-banner-name"><Emblem p={winner} size={22} /> {replay.players[winner]}</div>}
                    <div className="cc-banner-sub">
                      {winner >= 0 ? <>bank {replay.result.players[winner].score} · {replay.result.players[winner].kills} kills · {replay.result.players[winner].mined} mined</> : "no single winner"}
                    </div>
                    <div className="cc-banner-actions">
                      <button className="cc-btn cc-btn-primary" onClick={() => { seek(0); setPlaying(true); }}>Watch again</button>
                      <button className="cc-btn" onClick={() => setBannerClosed(true)}>Close</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="cc-transport">
            <div className="cc-buttons">
              <IconButton label="Restart (Home)" onClick={() => { setPlaying(false); seek(0); }} d="M6 5h2v14H6zM20 5v14L9 12z" />
              <IconButton label="Previous turn (←)" onClick={() => step(-1)} d="M15 6v12L6 12z" />
              <button className="cc-play" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play"} title="Play / pause (space)">
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d={playing ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M8 5v14l11-7z"} fill="currentColor" /></svg>
              </button>
              <IconButton label="Next turn (→)" onClick={() => step(1)} d="M9 6v12l9-6z" />
              <IconButton label="End (End)" onClick={() => { setPlaying(false); seek(last); }} d="M16 5h2v14h-2zM4 5v14l11-7z" />
            </div>
            <Timeline replay={replay} pos={turn} onSeek={(t) => { setPlaying(false); seek(t); }} />
          </div>

          <div className="cc-options">
            <div className="cc-seg" role="group" aria-label="Speed">
              {SPEEDS.map((s) => (
                <button key={s.label} className={speed === s.tps ? "on" : ""} onClick={() => setSpeed(s.tps)}>{s.label}</button>
              ))}
            </div>
            <div className="cc-seg" role="group" aria-label="Vision">
              <button className={fog === null ? "on" : ""} onClick={() => setFog(null)}>👁 All</button>
              {replay.players.map((n, p) => (
                <button key={p} className={fog === p ? "on" : ""} onClick={() => setFog(p)} title={`What ${n} can see`}>
                  <Emblem p={p} size={11} /> p{p}
                </button>
              ))}
            </div>
            {fog === null && (
              <label className="cc-toggle">
                <input type="checkbox" checked={showHazards} onChange={(e) => setShowHazards(e.target.checked)} />
                <span /> Hidden hazards
              </label>
            )}
            <span className="cc-keys">space ▸ play · ← → step</span>
          </div>
        </div>

        <aside className="cc-side">
          <section className="cc-panel">
            <h3>Bank race</h3>
            <BankChart replay={replay} turn={turn} onSeek={(t) => { setPlaying(false); seek(t); }} />
          </section>
          <section className="cc-panel cc-feed-panel">
            <h3>Turn {T.t}</h3>
            <EventFeed replay={replay} turn={turn} />
          </section>
          <Legend />
        </aside>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pieces

function IconButton({ label, onClick, d }: { label: string; onClick: () => void; d: string }) {
  return (
    <button className="cc-icon" onClick={onClick} aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d={d} fill="currentColor" /></svg>
    </button>
  );
}

export function Emblem({ p, size = 14 }: { p: number; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, dpr = window.devicePixelRatio || 1;
    cv.width = cv.height = Math.ceil(size * dpr);
    const ctx = cv.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    shapePath(ctx, p, size / 2, size / 2, size * 0.36);
    ctx.fillStyle = PLAYER_COLORS[p]; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1; ctx.stroke();
  }, [p, size]);
  return <canvas ref={ref} className="cc-emblem" style={{ width: size, height: size }} aria-hidden />;
}

function Scoreboard({ replay, turn, ended }: { replay: Replay; turn: number; ended: boolean }) {
  const T = replay.turns[turn], P = replay.turns[Math.max(0, turn - 1)];
  const res = replay.result.players;
  const maxLvl = replay.config.max_level;
  const alive = replay.players.map((_, p) => T.alive[p]);
  const lead = Math.max(...T.banks.filter((_, p) => alive[p]));
  return (
    <div className={`cc-score cc-score-${replay.num_players}`}>
      {replay.players.map((name, p) => {
        const rovers = T.rovers.filter((r) => r[1] === p);
        const cargo = rovers.reduce((s, r) => s + r[5], 0);
        const delta = T.banks[p] - P.banks[p];
        const leading = alive[p] && T.banks[p] === lead && replay.num_players > 1;
        return (
          <div key={p} className={`cc-player ${alive[p] ? "" : "dead"} ${leading ? "cc-lead" : ""}`} style={{ ["--pc" as string]: PLAYER_COLORS[p] }}>
            <div className="cc-player-top">
              <span className="cc-player-badge"><Emblem p={p} size={16} /></span>
              <div className="cc-player-name">
                <strong title={name}>{name}</strong>
                <span>p{p}{ended && ` · #${res[p].rank}`}{leading && !ended && " · leading"}</span>
              </div>
              <div className="cc-player-bank">
                <strong>{T.banks[p].toLocaleString()}</strong>
                {delta !== 0 && turn > 0 && <span className={delta > 0 ? "up" : "down"}>{delta > 0 ? "+" : ""}{delta}</span>}
              </div>
            </div>
            <div className="cc-player-stats">
              <span title={CLASS_SHORT.map((n, k) => `${n}: ${rovers.filter((r) => r[6] === k).length}`).join(" · ")}>
                <b>{rovers.length}</b> rovers
                <span className="cc-mix">
                  {CLASS_SHORT.map((_, k) => {
                    const c = rovers.filter((r) => r[6] === k).length;
                    return c ? <span key={k}><RoverIcon p={p} cls={k} size={14} />{c}</span> : null;
                  })}
                </span>
              </span>
              <span title="Ore carried by rovers, not yet deposited"><b>{cargo}</b> in cargo</span>
              <span className="cc-pips" title="Upgrade levels">
                {UP_NAMES.map((u, i) => (
                  <span key={u} className="cc-pip" title={`${u} ${T.levels[p][i]}/${maxLvl}`}>
                    {u[0]}
                    <i>{Array.from({ length: maxLvl }, (_, k) => <b key={k} className={k < T.levels[p][i] ? "on" : ""} />)}</i>
                  </span>
                ))}
              </span>
            </div>
            {!alive[p] && <div className="cc-dead-tag" title={res[p].reason}>ELIMINATED</div>}
          </div>
        );
      })}
    </div>
  );
}

/** Scrubber with a per-turn activity strip (combat) and elimination markers. Click or drag to seek. */
function Timeline({ replay, pos, onSeek }: { replay: Replay; pos: number; onSeek: (t: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [hoverT, setHoverT] = useState<number | null>(null);
  const [width, setWidth] = useState(400);
  const n = replay.turns.length;
  const activity = useMemo(() => replay.turns.map((t) => {
    let hits = 0, deaths = 0, dep = 0;
    for (const e of t.events) { if (e[0] === "atk") hits++; else if (e[0] === "die") deaths++; else if (e[0] === "dep") dep += e[2]; }
    return { hits, deaths, dep, score: hits + deaths * 3 };
  }), [replay]);
  const elims = useMemo(() => replay.turns.flatMap((t, i) => t.events.filter((e) => e[0] === "elim").map((e) => ({ t: i, p: e[1] as number }))), [replay]);

  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(120, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1, Hh = 40;
    cv.width = width * dpr; cv.height = Hh * dpr;
    const g = cv.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, Hh);
    const x = (t: number) => (t / Math.max(1, n - 1)) * width;
    g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(0, 12, width, 22);
    const max = Math.max(1, ...activity.map((a) => a.score));
    const bw = Math.max(1, width / n);
    activity.forEach((a, t) => {                                   // combat intensity bars
      if (!a.score) return;
      const h = 4 + (a.score / max) * 18;
      g.fillStyle = a.deaths ? "rgba(255,90,70,0.85)" : "rgba(255,150,80,0.55)";
      g.fillRect(x(t) - bw / 2, 34 - h, Math.max(1, bw - 0.5), h);
    });
    g.fillStyle = "rgba(51,140,237,0.18)"; g.fillRect(0, 12, x(pos), 22);   // played portion
    for (const el of elims) {                                       // elimination markers
      g.fillStyle = PLAYER_COLORS[el.p];
      g.beginPath(); g.moveTo(x(el.t), 10); g.lineTo(x(el.t) - 5, 2); g.lineTo(x(el.t) + 5, 2); g.closePath(); g.fill();
    }
    g.fillStyle = "#fff"; g.fillRect(x(pos) - 1, 8, 2, 30);         // playhead
    g.beginPath(); g.arc(x(pos), 9, 4.5, 0, Math.PI * 2); g.fill();
    if (hoverT !== null) { g.fillStyle = "rgba(255,255,255,0.4)"; g.fillRect(x(hoverT) - 0.5, 12, 1, 22); }
  }, [width, pos, hoverT, activity, elims, n]);

  const tAt = (e: React.PointerEvent) => {
    const b = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return Math.max(0, Math.min(n - 1, Math.round(((e.clientX - b.left) / b.width) * (n - 1))));
  };
  const a = hoverT !== null ? activity[hoverT] : null;
  return (
    <div className="cc-timeline">
      <canvas
        ref={ref}
        style={{ width, height: 40 }}
        role="slider" aria-label="Turn" aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={pos}
        onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); onSeek(tAt(e)); }}
        onPointerMove={(e) => { setHoverT(tAt(e)); if (e.buttons & 1) onSeek(tAt(e)); }}
        onPointerLeave={() => setHoverT(null)}
      />
      {hoverT !== null && a && (
        <div className="cc-timeline-tip" style={{ left: Math.min(width - 150, Math.max(0, (hoverT / Math.max(1, n - 1)) * width - 60)) }}>
          <strong>T{hoverT}</strong> · {a.hits} hits · {a.deaths} destroyed · +{a.dep} deposited
        </div>
      )}
    </div>
  );
}

/** Banks per player over the whole game; click to seek, hover for values. */
function BankChart({ replay, turn, onSeek }: { replay: Replay; turn: number; onSeek: (t: number) => void }) {
  const [hoverT, setHoverT] = useState<number | null>(null);
  const n = replay.turns.length, VW = 300, VH = 130, PAD = { l: 34, r: 8, t: 8, b: 16 };
  const max = useMemo(() => Math.max(1, ...replay.turns.flatMap((t) => t.banks)), [replay]);
  const nice = useMemo(() => { const m = Math.pow(10, Math.floor(Math.log10(max))); return Math.ceil(max / m) * m; }, [max]);
  const x = useCallback((t: number) => PAD.l + (t / Math.max(1, n - 1)) * (VW - PAD.l - PAD.r), [n]); // eslint-disable-line react-hooks/exhaustive-deps
  const y = useCallback((v: number) => VH - PAD.b - (v / nice) * (VH - PAD.t - PAD.b), [nice]); // eslint-disable-line react-hooks/exhaustive-deps
  const paths = useMemo(() => replay.players.map((_, p) => {
    const step = Math.max(1, Math.floor(n / 400));
    let d = "";
    for (let t = 0; t < n; t += step) d += `${t ? "L" : "M"}${x(t).toFixed(1)},${y(replay.turns[t].banks[p]).toFixed(1)}`;
    return d + `L${x(n - 1).toFixed(1)},${y(replay.turns[n - 1].banks[p]).toFixed(1)}`;
  }), [replay, n, x, y]);

  const tAt = (e: React.MouseEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - b.left) / b.width) * VW;
    return Math.max(0, Math.min(n - 1, Math.round(((vx - PAD.l) / (VW - PAD.l - PAD.r)) * (n - 1))));
  };
  const ht = hoverT ?? turn;

  return (
    <div>
      <div className="cc-chart-legend">
        {replay.players.map((name, p) => (
          <span key={p}><Emblem p={p} size={11} /> {name} <b>{replay.turns[ht].banks[p]}</b></span>
        ))}
        <span className="cc-chart-t">T{ht}</span>
      </div>
      <svg viewBox={`0 0 ${VW} ${VH}`} className="cc-chart" role="img" aria-label="Bank per player over time"
        onMouseMove={(e) => setHoverT(tAt(e))} onMouseLeave={() => setHoverT(null)} onClick={(e) => onSeek(tAt(e))}>
        {[0, 0.5, 1].map((q) => (
          <g key={q}>
            <line x1={PAD.l} x2={VW - PAD.r} y1={y(nice * q)} y2={y(nice * q)} stroke="rgba(255,255,255,0.08)" strokeWidth={0.6} />
            <text x={PAD.l - 4} y={y(nice * q)} fontSize={8} fill="#8a96b0" textAnchor="end" dominantBaseline="middle">{Math.round(nice * q)}</text>
          </g>
        ))}
        <text x={PAD.l} y={VH - 3} fontSize={8} fill="#8a96b0">0</text>
        <text x={VW - PAD.r} y={VH - 3} fontSize={8} fill="#8a96b0" textAnchor="end">{n - 1}</text>
        {paths.map((d, p) => <path key={p} d={d} fill="none" stroke={PLAYER_COLORS[p]} strokeWidth={2} strokeLinejoin="round" />)}
        <line x1={x(turn)} x2={x(turn)} y1={PAD.t} y2={VH - PAD.b} stroke="#fff" strokeWidth={1} />
        {replay.players.map((_, p) => <circle key={p} cx={x(ht)} cy={y(replay.turns[ht].banks[p])} r={3} fill={PLAYER_COLORS[p]} stroke="#0e121b" strokeWidth={1.5} />)}
        {hoverT !== null && <line x1={x(hoverT)} x2={x(hoverT)} y1={PAD.t} y2={VH - PAD.b} stroke="#fff" strokeWidth={0.6} strokeDasharray="2 2" />}
      </svg>
    </div>
  );
}

const ICON: Record<ReplayEvent[0], string> = {
  atk: "⚔", die: "✸", haz: "⚠", turret: "⌖", dep: "◆", raid: "☠", spawn: "✚", up: "▲", elim: "✖", warp: "◎", pick: "¤", scan: "◌", xfer: "⇄",
};

function EventFeed({ replay, turn }: { replay: Replay; turn: number }) {
  const T = replay.turns[turn];
  const owners = useMemo(() => {
    const m = new Map<number, number>();
    for (const r of (turn > 0 ? replay.turns[turn - 1].rovers : []).concat(T.rovers)) m.set(r[0], r[1]);
    return m;
  }, [replay, turn, T]);
  const Tag = ({ p }: { p: number | undefined }) =>
    p === undefined ? <span className="cc-tag">?</span> : <span className="cc-tag" style={{ color: PLAYER_COLORS[p] }}><Emblem p={p} size={9} />{replay.players[p]}</span>;
  const R = ({ id }: { id: number }) => <><Tag p={owners.get(id)} /> <span className="cc-id">#{id}</span></>;

  const line = (e: ReplayEvent) => {
    switch (e[0]) {
      case "atk": return <><R id={e[1]} /> hit <R id={e[2]} /></>;
      case "die": return <><R id={e[1]} /> destroyed <span className="cc-dim">({e[2]})</span></>;
      case "haz": return <><R id={e[1]} /> hit a hazard <span className="cc-dim">({e[2]},{e[3]})</span></>;
      case "turret": return <><Tag p={e[1]} /> turret shot <R id={e[2]} /></>;
      case "dep": return <><R id={e[1]} /> deposited <b className="cc-gold">{e[2]}</b></>;
      case "raid": return <><R id={e[1]} /> raided <b className="cc-red">{e[3]}</b> from <Tag p={e[2]} /></>;
      case "spawn": return <><Tag p={e[2]} /> built a {(e[3] ?? "STANDARD").toLowerCase()} <span className="cc-id">#{e[1]}</span></>;
      case "warp": return <><R id={e[1]} /> took a portal <span className="cc-dim">→ ({e[3] % replay.width},{Math.floor(e[3] / replay.width)})</span></>;
      case "pick": return <><R id={e[1]} /> picked up <b className="cc-gold">{e[2]}</b> coins</>;
      case "scan": return <><R id={e[1]} /> scanned for mines</>;
      case "xfer": return <><R id={e[1]} /> gave <b className="cc-gold">{e[3]}</b> to <span className="cc-id">#{e[2]}</span></>;
      case "up": return <><Tag p={e[1]} /> upgraded <b>{e[2]}</b> → {e[3]}</>;
      case "elim": return <><Tag p={e[1]} /> <b className="cc-red">eliminated</b> <span className="cc-dim">{e[2]}</span></>;
    }
  };
  const sum = { atk: 0, die: 0, dep: 0, spawn: 0 };
  for (const e of T.events) { if (e[0] === "atk") sum.atk++; else if (e[0] === "die") sum.die++; else if (e[0] === "dep") sum.dep += e[2]; else if (e[0] === "spawn") sum.spawn++; }

  return (
    <>
      <div className="cc-sum">
        <span className={sum.atk ? "hot" : ""}>⚔ {sum.atk}</span>
        <span className={sum.die ? "hot" : ""}>✸ {sum.die}</span>
        <span>◆ {sum.dep}</span>
        <span>✚ {sum.spawn}</span>
      </div>
      {T.events.length === 0 ? <p className="cc-empty">Quiet turn.</p> : (
        <ul className="cc-feed">
          {T.events.map((e, i) => <li key={i} className={`ev-${e[0]}`}><i>{ICON[e[0]]}</i><span>{line(e)}</span></li>)}
        </ul>
      )}
    </>
  );
}

function TileTooltip({ replay, ix, turn, fog, x, y, px, py, boardW }: {
  replay: Replay; ix: ReplayIndex; turn: number; fog: number | null; x: number; y: number; px: number; py: number; boardW: number;
}) {
  const i = y * replay.width + x;
  const vis = fog === null || ix.visible(fog, turn)[i] === 1;
  const rock = replay.rock[i] === "1";
  const ore = ix.oreAt(turn)[i];
  const vault = replay.vaults.findIndex(([vx, vy]) => vx === x && vy === y);
  const hazard = fog === null ? ix.hazardArmed(i, turn) : ix.knownHazard(fog, turn, i, ix.sensed(fog, turn));
  const coins = ix.coinsAt(turn)[i];
  const portal = ix.portalAt.get(i);
  const showExit = portal && (fog === null || ix.portalKnown(fog, portal[0], turn));
  const rovers = vis ? replay.turns[turn].rovers.filter((r) => r[2] === x && r[3] === y) : [];
  const left = px > boardW - 200 ? px - 190 : px + 16;
  return (
    <div className="cc-tip" style={{ left, top: py + 16 }}>
      <div className="cc-tip-head">({x}, {y}) {!vis && <span className="cc-dim">· unseen by p{fog}</span>}</div>
      <div>
        {rock ? "Rock" : ore > 0 ? <>Ore <b className="cc-gold">{ore}</b></> : "Open ground"}
        {ix.oilSet.has(i) && <b className="cc-oil"> · oil</b>}
        {hazard && <b className="cc-red"> · mine</b>}
      </div>
      {vis && coins > 0 && <div>Dropped coins <b className="cc-gold">{coins}</b></div>}
      {portal && <div className="cc-oil">Portal {portal[0] + 1}{showExit ? <> → ({portal[1] % replay.width}, {Math.floor(portal[1] / replay.width)})</> : " → unknown"}</div>}
      {vault >= 0 && <div><Emblem p={vault} size={10} /> Vault of {replay.players[vault]}</div>}
      {rovers.map((r) => (
        <div key={r[0]}>
          <Emblem p={r[1]} size={10} /> {CLASS_SHORT[r[6]]} #{r[0]} · hp {r[4]}/{ix.maxHp(r[1], r[6], turn)} · cargo {r[5]}/{ix.cargoCap(r[1], r[6], turn)}
          {r[7] ? <span className="cc-oil"> · stuck</span> : null}
        </div>
      ))}
    </div>
  );
}

/** A small rover sprite for the scoreboard and legend. */
function RoverIcon({ p, cls, size = 16 }: { p: number; cls: number; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, dpr = window.devicePixelRatio || 1;
    cv.width = cv.height = Math.ceil(size * dpr);
    const g = cv.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintRover(g, size, PLAYER_COLORS[p], cls);
  }, [p, cls, size]);
  return <canvas ref={ref} className="cc-emblem" style={{ width: size, height: size }} aria-hidden />;
}

function Legend() {
  return (
    <section className="cc-panel cc-legend">
      <h3>Rovers</h3>
      <div><RoverIcon p={0} cls={0} size={20} /> <span><b>Standard</b> · balanced, full-strength attack</span></div>
      <div><RoverIcon p={0} cls={1} size={20} /> <span><b>Miner</b> · mines twice as fast, fragile</span></div>
      <div><RoverIcon p={0} cls={2} size={20} /> <span><b>Carrier</b> · huge cargo, can't mine</span></div>
      <div><RoverIcon p={0} cls={3} size={20} /> <span><b>Scout</b> · cheap, sees far, senses mines</span></div>
      <h3 className="cc-legend-gap">Map</h3>
      <div><i className="sw" style={{ background: C.rockTop, borderRadius: 3 }} /> Rock (impassable)</div>
      <div><i className="sw" style={{ background: C.ore }} /> Ore crystals: bigger = richer</div>
      <div><i className="sw sw-oil" /> Oil: costs an extra turn to leave</div>
      <div><i className="sw sw-portal">1</i> Portal: same number = linked pair</div>
      <div><i className="sw" style={{ background: C.coin }} /> Dropped coins: walk over to collect</div>
      <div><i className="sw sw-haz">!</i> Concealed mine (spectators see all)</div>
      <div><i className="sw" style={{ background: PLAYER_COLORS[0], borderRadius: 3 }} /> Vault · dashed = turret range</div>
    </section>
  );
}

/**
 * A compact, looping replay clip for docs pages and the home page.
 * Autoplays while on screen (unless the visitor prefers reduced motion), loops with a short pause,
 * and shows the scenario's note for the current turn.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Renderer } from "../replay/draw";
import { Replay, ReplayIndex } from "../replay/replay";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function MiniReplay({
  replay, notes, caption, fog = null, tps = 2.2, from = 0, to, maxCell = 52, controls = true, className = "",
}: {
  replay: Replay; notes?: string[]; caption?: string; fog?: number | null; tps?: number;
  from?: number; to?: number; maxCell?: number; controls?: boolean; className?: string;
}) {
  const ix = useMemo(() => new ReplayIndex(replay), [replay]);
  const renderer = useMemo(() => new Renderer(ix), [ix]);
  const W = replay.width, H = replay.height;
  const last = Math.min(replay.turns.length - 1, to ?? Infinity);
  const first = Math.min(from, last);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const posRef = useRef(first);
  const [turn, setTurn] = useState(first);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [cs, setCs] = useState(24);
  const userPaused = useRef(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setCs(Math.max(6, Math.min(maxCell, Math.floor(e.contentRect.width / W)))));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, [W, maxCell]);

  // autoplay on screen, pause off screen
  useEffect(() => {
    if (visible && !userPaused.current && !reducedMotion()) setPlaying(true);
    if (!visible) setPlaying(false);
  }, [visible]);

  const draw = useCallback(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    const pw = Math.round(W * cs * dpr), ph = Math.round(H * cs * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const ctx = cv.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderer.draw(ctx, posRef.current, cs, dpr, { fog, showHazards: true });
  }, [renderer, W, H, cs, fog]);

  useEffect(() => {
    if (!playing) { draw(); return; }
    let raf = 0, prev: number | null = null, holdUntil = 0;
    const tick = (ts: number) => {
      const dt = prev === null ? 0 : Math.max(0, ts - prev) / 1000;
      prev = ts;
      if (ts < holdUntil) { raf = requestAnimationFrame(tick); return; }
      if (posRef.current >= last) {                 // loop: hold on the last frame, then restart
        if (holdUntil === 0) { holdUntil = ts + 1600; raf = requestAnimationFrame(tick); return; }
        holdUntil = 0; posRef.current = first;
      } else {
        posRef.current = Math.min(last, posRef.current + dt * tps);
        if (posRef.current >= last) holdUntil = ts + 1600;
      }
      setTurn(Math.floor(posRef.current));
      draw();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, draw, last, first, tps]);

  const seek = (t: number) => {
    userPaused.current = true; setPlaying(false);
    posRef.current = Math.max(first, Math.min(last, t)); setTurn(Math.floor(posRef.current)); draw();
  };

  // the latest non-empty note up to this turn
  let note = "";
  if (notes) for (let t = turn; t >= 0 && !note; t--) note = notes[t] ?? "";
  const span = Math.max(1, last - first);

  return (
    <figure className={`mini ${className}`}>
      <div ref={wrapRef} className="mini-board">
        <canvas ref={canvasRef} style={{ width: W * cs, height: H * cs }} aria-label={caption ?? "Game animation"} />
        {fog !== null && <span className="mini-badge">{replay.players[fog] ?? `p${fog}`}'s view</span>}
      </div>
      {controls && (
        <div className="mini-controls">
          <button onClick={() => { const p = !playing; userPaused.current = !p; setPlaying(p); }} aria-label={playing ? "Pause" : "Play"}>
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden><path fill="currentColor" d={playing ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M8 5v14l11-7z"} /></svg>
          </button>
          <button onClick={() => seek(Math.ceil(posRef.current) - 1)} aria-label="Previous turn">
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden><path fill="currentColor" d="M15 6v12L6 12z" /></svg>
          </button>
          <button onClick={() => seek(Math.floor(posRef.current) + 1)} aria-label="Next turn">
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden><path fill="currentColor" d="M9 6v12l9-6z" /></svg>
          </button>
          <div className="mini-track" onClick={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            seek(first + Math.round(((e.clientX - b.left) / b.width) * span));
          }}>
            <div className="mini-fill" style={{ width: `${((turn - first) / span) * 100}%` }} />
          </div>
          <span className="mini-turn">T{turn}</span>
        </div>
      )}
      {(note || caption) && (
        <figcaption>
          {note && <span className="mini-note" key={note}>{note}</span>}
          {caption && <span className="mini-caption">{caption}</span>}
        </figcaption>
      )}
    </figure>
  );
}

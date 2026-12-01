/**
 * Animated home-page backdrop: twinkling stars, drifting dust, an alien horizon with slow parallax
 * and the occasional shooting star. Pauses off screen; renders a still frame for reduced motion.
 */
import { useEffect, useRef } from "react";

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export default function HeroBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, raf = 0, visible = true;
    let stars: { x: number; y: number; r: number; p: number; s: number }[] = [];
    let dust: { x: number; y: number; r: number; vx: number; vy: number; a: number }[] = [];
    let ridges: number[][] = [];
    let shoot: { x: number; y: number; vx: number; vy: number; life: number } | null = null;

    const ridge = (n: number, rough: number) => {
      const pts: number[] = [];
      let v = rnd(0.3, 0.7);
      for (let i = 0; i <= n; i++) { v = Math.max(0, Math.min(1, v + rnd(-rough, rough))); pts.push(v); }
      return pts;
    };
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.round((w * h) / 2600) }, () => ({ x: rnd(0, w), y: rnd(0, h * 0.8), r: rnd(0.3, 1.4), p: rnd(0, 6.28), s: rnd(0.4, 1.6) }));
      dust = Array.from({ length: Math.round(w / 18) }, () => ({ x: rnd(0, w), y: rnd(h * 0.35, h), r: rnd(0.6, 2.2), vx: rnd(4, 14), vy: rnd(-2, 2), a: rnd(0.08, 0.3) }));
      ridges = [ridge(48, 0.08), ridge(40, 0.1), ridge(32, 0.12)];
    };

    const draw = (t: number) => {
      const s = t / 1000;
      ctx.clearRect(0, 0, w, h);
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#070a14"); sky.addColorStop(0.55, "#101a33"); sky.addColorStop(1, "#1d1a2e");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      // a distant planet
      const px = w * 0.8, py = h * 0.24, pr = Math.min(w, h) * 0.16;
      const pg = ctx.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.1, px, py, pr);
      pg.addColorStop(0, "rgba(120,150,255,0.35)"); pg.addColorStop(1, "rgba(40,50,110,0.05)");
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(150,170,255,0.18)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(px, py, pr * 1.6, pr * 0.35, -0.3, 0, Math.PI * 2); ctx.stroke();
      // stars
      for (const st of stars) {
        ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s * st.s + st.p));
        ctx.fillStyle = "#dfe8ff"; ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // shooting star
      if (!still) {
        if (!shoot && Math.random() < 0.004) shoot = { x: rnd(w * 0.1, w * 0.7), y: rnd(0, h * 0.3), vx: rnd(380, 560), vy: rnd(110, 200), life: 1 };
        if (shoot) {
          const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 0.18, shoot.y - shoot.vy * 0.18);
          g.addColorStop(0, `rgba(255,255,255,${shoot.life})`); g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.strokeStyle = g; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(shoot.x, shoot.y); ctx.lineTo(shoot.x - shoot.vx * 0.18, shoot.y - shoot.vy * 0.18); ctx.stroke();
          shoot.x += shoot.vx / 60; shoot.y += shoot.vy / 60; shoot.life -= 0.02;
          if (shoot.life <= 0) shoot = null;
        }
      }
      // horizon ridges with parallax
      const cols = ["#1b2140", "#161a30", "#0f1222"];
      ridges.forEach((pts, k) => {
        const base = h * (0.62 + k * 0.1), amp = h * (0.14 - k * 0.03), off = still ? 0 : (s * (4 + k * 6)) % (w / (pts.length - 1));
        ctx.fillStyle = cols[k];
        ctx.beginPath(); ctx.moveTo(-w, h);
        for (let i = 0; i < pts.length * 2; i++) {
          const v = pts[i % pts.length];
          ctx.lineTo(i * (w / (pts.length - 1)) - off - w * 0.02, base - v * amp);
        }
        ctx.lineTo(w * 2, h); ctx.closePath(); ctx.fill();
      });
      // a faint glow of ore on the ground
      const og = ctx.createRadialGradient(w * 0.3, h * 0.98, 0, w * 0.3, h * 0.98, w * 0.35);
      og.addColorStop(0, "rgba(245,197,66,0.12)"); og.addColorStop(1, "rgba(245,197,66,0)");
      ctx.fillStyle = og; ctx.fillRect(0, h * 0.6, w, h * 0.4);
      // dust
      for (const d of dust) {
        if (!still) { d.x += d.vx / 60; d.y += (d.vy + Math.sin(s + d.r) * 2) / 60; if (d.x > w + 5) { d.x = -5; d.y = rnd(h * 0.35, h); } }
        ctx.fillStyle = `rgba(255,214,170,${d.a})`; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
      }
    };

    const loop = (t: number) => { if (visible) draw(t); raf = requestAnimationFrame(loop); };
    resize();
    const ro = new ResizeObserver(() => { resize(); if (still) draw(0); }); ro.observe(cv);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(cv);
    if (still) draw(0); else raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  return <canvas ref={ref} className="hero-backdrop" aria-hidden />;
}

/**
 * Canvas renderer for a replay at a fractional position.
 * pos = k + f means "f of the way through the animation from turn k to turn k+1";
 * the events shown during that transition are the ones recorded for turn k+1.
 *
 * Inside one transition the engine's resolution order is played back in phases:
 *   attacks 0–.35 · moves .30–.70 · hazards .45–.80 · turrets .55–.85 · deposits/raids/spawns .70–1
 *
 * The board always uses its own dark "game" palette, whatever the site theme is.
 * Sprites are drawn procedurally once per cell size and cached.
 */
import { ReplayEvent, ReplayIndex, RoverTuple, UP_NAMES } from "./replay";

/** Player colours: validated categorical steps for a dark surface. Identity is also carried by shapes. */
export const PLAYER_COLORS = ["#338ced", "#e76624", "#00a888", "#e24d8b"];

export const C = {
  ground: ["#141925", "#161b28", "#181e2b", "#131823"],
  rockTop: "#4a5470", rockHi: "#6c7895", rockFace: "#272d3d", rockDark: "#1d2230",
  oreHi: "#fff2b0", ore: "#f5c542", oreDeep: "#b97a00",
  hazard: "#ff4d5e", text: "#f1f5ff", surface: "#0e121b", fire: "#ffb347",
  portal: "#b18cff", oil: "#07080c", coin: "#ffd45c",
};

export interface DrawOptions {
  fog: number | null; // player index whose vision to show, or null for spectator
  showHazards: boolean;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const phase = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const ease = (x: number) => x * x * (3 - 2 * x);
const live = (a: number) => a > 0 && a < 1;

/** Deterministic hash -> [0, 1). */
export function hash(a: number, b = 0): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Player-specific emblem so identity never relies on colour alone. */
export function shapePath(ctx: CanvasRenderingContext2D, p: number, cx: number, cy: number, r: number) {
  ctx.beginPath();
  switch (p) {
    case 0: ctx.arc(cx, cy, r, 0, Math.PI * 2); break;
    case 1: ctx.rect(cx - r * 0.88, cy - r * 0.88, r * 1.76, r * 1.76); break;
    case 2: ctx.moveTo(cx, cy - r * 1.1); ctx.lineTo(cx + r, cy + r * 0.8); ctx.lineTo(cx - r, cy + r * 0.8); ctx.closePath(); break;
    default: ctx.moveTo(cx, cy - r * 1.15); ctx.lineTo(cx + r * 1.15, cy); ctx.lineTo(cx, cy + r * 1.15); ctx.lineTo(cx - r * 1.15, cy); ctx.closePath();
  }
}

function makeCanvas(w: number, h: number, dpr: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.ceil(w * dpr)); cv.height = Math.max(1, Math.ceil(h * dpr));
  const ctx = cv.getContext("2d")!;
  ctx.scale(dpr, dpr);
  return [cv, ctx];
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

const ANGLE = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
const lerpAngle = (a: number, b: number, t: number) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

/** Draw a rover of class cls (0 standard, 1 miner, 2 carrier, 3 scout) facing north into a box of size s at (0,0). */
export function paintRover(g: CanvasRenderingContext2D, s: number, color: string, cls: number) {
  const c = s / 2;
  const body = (x: number, y: number, w: number, h: number, r: number) => {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, shade(color, 0.35)); gr.addColorStop(0.5, color); gr.addColorStop(1, shade(color, -0.35));
    g.fillStyle = gr; roundRect(g, x, y, w, h, r); g.fill();
    g.strokeStyle = "rgba(0,0,0,0.55)"; g.lineWidth = Math.max(0.8, s * 0.03); g.stroke();
  };
  const tracks = (x0: number, x1: number, y: number, h: number, w: number) => {
    for (const tx of [x0, x1]) {
      g.fillStyle = "#0b0e15"; roundRect(g, tx, y, w, h, s * 0.05); g.fill();
      g.strokeStyle = "#323a4d"; g.lineWidth = Math.max(0.6, s * 0.03); g.beginPath();
      for (let k = 1; k < 7; k++) { const ty = y + (k * h) / 7; g.moveTo(tx + w * 0.15, ty); g.lineTo(tx + w * 0.85, ty); }
      g.stroke();
    }
  };
  const lights = (y: number, dx: number) => {
    g.fillStyle = "#fff6c8";
    for (const hx of [c - dx, c + dx]) { g.beginPath(); g.arc(hx, y, s * 0.035, 0, Math.PI * 2); g.fill(); }
  };
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.beginPath(); g.ellipse(c, c + s * 0.06, s * 0.4, s * 0.4, 0, 0, Math.PI * 2); g.fill();

  if (cls === 1) {                                   // MINER: squat body, big striped drill up front
    tracks(c - s * 0.37, c + s * 0.2, c - s * 0.22, s * 0.58, s * 0.17);
    g.fillStyle = "#c9ced8"; g.beginPath();
    g.moveTo(c - s * 0.17, c - s * 0.2); g.lineTo(c, c - s * 0.48); g.lineTo(c + s * 0.17, c - s * 0.2); g.closePath(); g.fill();
    g.strokeStyle = "#5b6478"; g.lineWidth = Math.max(0.7, s * 0.03); g.beginPath();
    for (let k = 1; k < 4; k++) { const y = c - s * 0.2 - k * s * 0.07, w = s * 0.17 * (1 - k * 0.25); g.moveTo(c - w, y + s * 0.03); g.lineTo(c + w, y - s * 0.02); }
    g.stroke();
    body(c - s * 0.23, c - s * 0.2, s * 0.46, s * 0.5, s * 0.08);
    g.fillStyle = "rgba(20,24,34,0.8)"; g.fillRect(c - s * 0.12, c - s * 0.1, s * 0.24, s * 0.06);
  } else if (cls === 2) {                            // CARRIER: long hauler with a big open bed
    tracks(c - s * 0.42, c + s * 0.25, c - s * 0.4, s * 0.8, s * 0.17);
    body(c - s * 0.27, c - s * 0.42, s * 0.54, s * 0.84, s * 0.08);
    g.fillStyle = "rgba(220,240,255,0.92)"; roundRect(g, c - s * 0.16, c - s * 0.39, s * 0.32, s * 0.1, s * 0.04); g.fill();
    g.fillStyle = "rgba(8,10,16,0.8)"; roundRect(g, c - s * 0.2, c - s * 0.22, s * 0.4, s * 0.58, s * 0.05); g.fill();
    lights(c - s * 0.43, s * 0.18);
  } else if (cls === 3) {                            // SCOUT: slim and fast, radar dish
    g.fillStyle = "#0b0e15";
    for (const wx of [c - s * 0.3, c + s * 0.3]) for (const wy of [c - s * 0.2, c + s * 0.2]) { g.beginPath(); g.arc(wx, wy, s * 0.08, 0, Math.PI * 2); g.fill(); }
    body(c - s * 0.16, c - s * 0.34, s * 0.32, s * 0.66, s * 0.14);
    g.strokeStyle = "rgba(230,240,255,0.95)"; g.lineWidth = Math.max(0.8, s * 0.04);
    g.beginPath(); g.arc(c, c + s * 0.08, s * 0.12, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    g.beginPath(); g.moveTo(c, c + s * 0.08); g.lineTo(c + s * 0.1, c - s * 0.1); g.stroke();
    g.fillStyle = "#fff6c8"; g.beginPath(); g.arc(c + s * 0.1, c - s * 0.1, s * 0.03, 0, Math.PI * 2); g.fill();
    lights(c - s * 0.33, s * 0.08);
  } else {                                           // STANDARD: balanced combat rover with a cannon
    tracks(c - s * 0.37, c + s * 0.2, c - s * 0.34, s * 0.68, s * 0.17);
    body(c - s * 0.22, c - s * 0.3, s * 0.44, s * 0.6, s * 0.1);
    g.fillStyle = "#2b3142"; g.fillRect(c - s * 0.035, c - s * 0.5, s * 0.07, s * 0.3);
    g.fillStyle = "rgba(220,240,255,0.92)"; roundRect(g, c - s * 0.14, c - s * 0.27, s * 0.28, s * 0.12, s * 0.05); g.fill();
    g.fillStyle = "#1c2130"; g.beginPath(); g.arc(c, c - s * 0.05, s * 0.11, 0, Math.PI * 2); g.fill();
    lights(c - s * 0.32, s * 0.16);
  }
}

export class Renderer {
  private key = "";
  private terrain!: HTMLCanvasElement;
  private rovers: HTMLCanvasElement[][] = [];
  private vaults: HTMLCanvasElement[] = [];
  private crystals: HTMLCanvasElement[][] = [];
  private hazard!: HTMLCanvasElement;
  private coinSprites: HTMLCanvasElement[] = [];
  private fog = document.createElement("canvas");

  constructor(private ix: ReplayIndex) {}

  // ------------------------------------------------------------------ sprite building
  private ensure(cs: number, dpr: number) {
    const key = `${cs}@${dpr}`;
    if (key === this.key) return;
    this.key = key;
    this.buildTerrain(cs, dpr);
    this.rovers = PLAYER_COLORS.map((c) => [0, 1, 2, 3].map((k) => this.buildRover(cs, dpr, c, k)));
    this.coinSprites = [1, 2, 3].map((n) => this.buildCoins(cs, dpr, n));
    this.vaults = PLAYER_COLORS.map((c, p) => this.buildVault(cs, dpr, c, p));
    this.crystals = [1, 2, 3, 4].map((lvl) => [0, 1, 2].map((v) => this.buildCrystal(cs, dpr, lvl, v)));
    this.hazard = this.buildHazard(cs, dpr);
  }

  private buildTerrain(cs: number, dpr: number) {
    const r = this.ix.r, W = r.width, H = r.height;
    const [cv, g] = makeCanvas(W * cs, H * cs, dpr);
    const rock = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || r.rock[y * W + x] === "1";
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, px = x * cs, py = y * cs;
      if (rock(x, y)) continue;
      g.fillStyle = C.ground[Math.floor(hash(i, 7) * C.ground.length)];
      g.fillRect(px, py, cs, cs);
      for (let k = 0; k < 2; k++) if (hash(i, 11 + k) < 0.3) {       // pebbles
        g.fillStyle = `rgba(255,255,255,${0.03 + hash(i, 20 + k) * 0.04})`;
        g.beginPath(); g.arc(px + hash(i, 30 + k) * cs, py + hash(i, 40 + k) * cs, cs * (0.04 + hash(i, 50 + k) * 0.05), 0, Math.PI * 2); g.fill();
      }
      if (rock(x, y - 1)) {                                          // shadow cast by the rock above
        const gr = g.createLinearGradient(0, py, 0, py + cs * 0.45);
        gr.addColorStop(0, "rgba(0,0,0,0.45)"); gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr; g.fillRect(px, py, cs, cs * 0.45);
      }
      if (rock(x - 1, y)) {
        const gr = g.createLinearGradient(px, 0, px + cs * 0.25, 0);
        gr.addColorStop(0, "rgba(0,0,0,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr; g.fillRect(px, py, cs * 0.25, cs);
      }
    }
    // faint grid on open ground
    g.strokeStyle = "rgba(255,255,255,0.03)"; g.lineWidth = 1; g.beginPath();
    for (let x = 1; x < W; x++) { g.moveTo(x * cs + 0.5, 0); g.lineTo(x * cs + 0.5, H * cs); }
    for (let y = 1; y < H; y++) { g.moveTo(0, y * cs + 0.5); g.lineTo(W * cs, y * cs + 0.5); }
    g.stroke();
    // rock: plateau top, lit top edge, cliff face where the ground is below
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!rock(x, y)) continue;
      const i = y * W + x, px = x * cs, py = y * cs;
      g.fillStyle = shade(C.rockTop, (hash(i, 3) - 0.5) * 0.12);
      g.fillRect(px, py, cs, cs);
      if (!rock(x, y + 1)) {
        const gr = g.createLinearGradient(0, py + cs * 0.62, 0, py + cs);
        gr.addColorStop(0, C.rockFace); gr.addColorStop(1, C.rockDark);
        g.fillStyle = gr; g.fillRect(px, py + cs * 0.62, cs, cs * 0.38);
      }
      if (!rock(x, y - 1)) { g.fillStyle = C.rockHi; g.fillRect(px, py, cs, Math.max(1, cs * 0.08)); }
      if (!rock(x - 1, y)) { g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(px, py, Math.max(1, cs * 0.06), cs); }
      if (!rock(x + 1, y)) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(px + cs - Math.max(1, cs * 0.06), py, Math.max(1, cs * 0.06), cs); }
      for (let k = 0; k < 3; k++) if (hash(i, 60 + k) < 0.5) {      // cracks / speckles
        g.fillStyle = hash(i, 70 + k) < 0.5 ? "rgba(0,0,0,0.18)" : "rgba(255,255,255,0.07)";
        g.fillRect(px + hash(i, 80 + k) * cs * 0.8, py + hash(i, 90 + k) * cs * 0.5, cs * 0.12, cs * 0.06);
      }
    }
    // oil slicks: dark glossy puddles that merge with neighbouring oil
    const isOil = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && this.ix.oilSet.has(y * W + x);
    for (const i of r.oil) {
      const x = i % W, y = Math.floor(i / W), px = x * cs, py = y * cs, m = cs * 0.12;
      const l = isOil(x - 1, y) ? 0 : m, rr = isOil(x + 1, y) ? 0 : m, t = isOil(x, y - 1) ? 0 : m, b = isOil(x, y + 1) ? 0 : m;
      g.fillStyle = "rgba(5,6,10,0.92)";
      roundRect(g, px + l, py + t, cs - l - rr, cs - t - b, Math.min(cs * 0.3, Math.max(l, rr, t, b) * 2.5 || 0.01));
      g.fill();
      const sh = g.createLinearGradient(px, py, px + cs, py + cs);
      sh.addColorStop(0, "rgba(120,80,255,0.08)"); sh.addColorStop(0.45, "rgba(140,100,255,0.32)");
      sh.addColorStop(0.62, "rgba(0,210,190,0.26)"); sh.addColorStop(1, "rgba(0,200,180,0.06)");
      g.fillStyle = sh; g.fill();
      g.strokeStyle = "rgba(170,140,255,0.35)"; g.lineWidth = Math.max(0.8, cs * 0.05); g.stroke();
      if (hash(i, 9) < 0.6) {
        g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = Math.max(0.6, cs * 0.04);
        g.beginPath(); g.ellipse(px + cs * (0.3 + hash(i, 1) * 0.4), py + cs * (0.3 + hash(i, 2) * 0.4), cs * 0.12, cs * 0.05, -0.5, Math.PI, Math.PI * 1.8); g.stroke();
      }
    }
    this.terrain = cv;
  }

  private buildRover(cs: number, dpr: number, color: string, cls: number) {
    const [cv, g] = makeCanvas(cs, cs, dpr);
    paintRover(g, cs, color, cls);
    return cv;
  }

  private buildVault(cs: number, dpr: number, color: string, p: number) {
    const s = cs * 1.9, c = s / 2;
    const [cv, g] = makeCanvas(s, s, dpr);
    const oct = (r: number) => {
      g.beginPath();
      for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + (k * Math.PI) / 4; g[k ? "lineTo" : "moveTo"](c + Math.cos(a) * r, c + Math.sin(a) * r); }
      g.closePath();
    };
    g.fillStyle = "rgba(0,0,0,0.45)"; g.beginPath(); g.ellipse(c, c + cs * 0.1, cs * 0.85, cs * 0.8, 0, 0, Math.PI * 2); g.fill();
    oct(cs * 0.82); g.fillStyle = "#262c3c"; g.fill(); g.strokeStyle = color; g.lineWidth = Math.max(1.5, cs * 0.08); g.stroke();
    for (let k = 0; k < 4; k++) {                                     // pylons
      const a = Math.PI / 4 + (k * Math.PI) / 2, px = c + Math.cos(a) * cs * 0.62, py = c + Math.sin(a) * cs * 0.62;
      g.fillStyle = shade(color, -0.3); g.fillRect(px - cs * 0.1, py - cs * 0.1, cs * 0.2, cs * 0.2);
      g.fillStyle = shade(color, 0.4); g.fillRect(px - cs * 0.05, py - cs * 0.05, cs * 0.1, cs * 0.1);
    }
    oct(cs * 0.5); g.fillStyle = "#161a25"; g.fill();
    const core = g.createRadialGradient(c, c, 0, c, c, cs * 0.45);
    core.addColorStop(0, "#ffffff"); core.addColorStop(0.35, shade(color, 0.3)); core.addColorStop(1, rgba(color, 0));
    g.fillStyle = core; g.beginPath(); g.arc(c, c, cs * 0.45, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(14,18,27,0.85)"; shapePath(g, p, c, c, cs * 0.14); g.fill();
    return cv;
  }

  private buildCrystal(cs: number, dpr: number, lvl: number, variant: number) {
    const [cv, g] = makeCanvas(cs, cs, dpr);
    const glow = g.createRadialGradient(cs / 2, cs / 2, 0, cs / 2, cs / 2, cs * 0.55);
    glow.addColorStop(0, `rgba(255,200,60,${0.08 + lvl * 0.06})`); glow.addColorStop(1, "rgba(255,200,60,0)");
    g.fillStyle = glow; g.fillRect(0, 0, cs, cs);
    for (let j = 0; j < lvl; j++) {
      const h = (k: number) => hash(variant * 31 + j * 7 + lvl * 101, k);
      const x = cs / 2 + (h(1) - 0.5) * cs * 0.5, y = cs / 2 + (h(2) - 0.5) * cs * 0.35 + cs * 0.05;
      const l = cs * (0.22 + 0.06 * lvl) * (0.75 + h(3) * 0.4), w = l * 0.38;
      g.save(); g.translate(x, y); g.rotate((h(4) - 0.5) * 0.9);
      g.beginPath();
      g.moveTo(0, -l / 2); g.lineTo(w / 2, -l / 4); g.lineTo(w / 2, l / 3); g.lineTo(0, l / 2); g.lineTo(-w / 2, l / 3); g.lineTo(-w / 2, -l / 4);
      g.closePath();
      const gr = g.createLinearGradient(-w / 2, 0, w / 2, 0);
      gr.addColorStop(0, C.oreHi); gr.addColorStop(0.45, C.ore); gr.addColorStop(1, C.oreDeep);
      g.fillStyle = gr; g.fill();
      g.strokeStyle = "rgba(80,50,0,0.6)"; g.lineWidth = Math.max(0.5, cs * 0.02); g.stroke();
      g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = Math.max(0.5, cs * 0.025);
      g.beginPath(); g.moveTo(-w * 0.1, -l * 0.4); g.lineTo(-w * 0.1, l * 0.25); g.stroke();
      g.restore();
    }
    return cv;
  }

  private buildCoins(cs: number, dpr: number, n: number) {
    const [cv, g] = makeCanvas(cs, cs, dpr);
    const glow = g.createRadialGradient(cs / 2, cs / 2, 0, cs / 2, cs / 2, cs * 0.5);
    glow.addColorStop(0, "rgba(255,212,92,0.35)"); glow.addColorStop(1, "rgba(255,212,92,0)");
    g.fillStyle = glow; g.fillRect(0, 0, cs, cs);
    const spots = [[0.5, 0.58], [0.34, 0.66], [0.66, 0.68]];
    for (let k = 0; k < n; k++) {
      const [fx, fy] = spots[k];
      for (let h = 0; h < 3 - k; h++) {                      // little stacks
        const x = cs * fx, y = cs * fy - h * cs * 0.07;
        g.fillStyle = "#9a6a00"; g.beginPath(); g.ellipse(x, y + cs * 0.03, cs * 0.14, cs * 0.07, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.coin; g.beginPath(); g.ellipse(x, y, cs * 0.14, cs * 0.07, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = Math.max(0.5, cs * 0.02);
        g.beginPath(); g.ellipse(x, y, cs * 0.08, cs * 0.035, 0, 0, Math.PI * 2); g.stroke();
      }
    }
    return cv;
  }

  private buildHazard(cs: number, dpr: number) {
    const [cv, g] = makeCanvas(cs, cs, dpr);
    const c = cs / 2, r = cs * 0.3;
    g.fillStyle = "rgba(255,77,94,0.16)"; g.beginPath(); g.arc(c, c, cs * 0.45, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(c, c - r); g.lineTo(c + r, c + r * 0.75); g.lineTo(c - r, c + r * 0.75); g.closePath();
    g.fillStyle = "rgba(40,8,12,0.85)"; g.fill();
    g.strokeStyle = C.hazard; g.lineWidth = Math.max(1, cs * 0.07); g.lineJoin = "round"; g.stroke();
    g.fillStyle = C.hazard; g.fillRect(c - cs * 0.03, c - r * 0.45, cs * 0.06, r * 0.65); g.fillRect(c - cs * 0.03, c + r * 0.35, cs * 0.06, cs * 0.06);
    return cv;
  }

  // ------------------------------------------------------------------ frame
  draw(ctx: CanvasRenderingContext2D, rawPos: number, cs: number, dpr: number, opt: DrawOptions) {
    const ix = this.ix, r = ix.r, W = r.width, H = r.height, last = r.turns.length - 1;
    this.ensure(cs, dpr);
    const pos = Math.max(0, Math.min(last, Number.isFinite(rawPos) ? rawPos : 0));
    const k = Math.min(last, Math.floor(pos));
    const f = k >= last ? 0 : pos - k;
    const nk = Math.min(last, k + 1);
    const shown = f < 0.5 ? k : nk;
    const T0 = r.turns[k], T1 = r.turns[nk];
    const ev: ReplayEvent[] = f > 0 ? T1.events : [];
    const center = (x: number, y: number): [number, number] => [x * cs + cs / 2, y * cs + cs / 2];

    ctx.clearRect(0, 0, W * cs, H * cs);
    ctx.drawImage(this.terrain, 0, 0, W * cs, H * cs);

    // ---------- ore: warm ground stain + crystals sized by amount
    const ore = ix.oreAt(shown);
    for (let i = 0; i < W * H; i++) {
      const o = ore[i];
      if (o <= 0) continue;
      const x = (i % W) * cs, y = Math.floor(i / W) * cs;
      ctx.fillStyle = `rgba(245,190,60,${Math.min(0.22, 0.03 + o / 1500)})`;
      ctx.fillRect(x, y, cs, cs);
      const lvl = o >= 220 ? 4 : o >= 120 ? 3 : o >= 60 ? 2 : o >= 20 ? 1 : 0;
      if (lvl) ctx.drawImage(this.crystals[lvl - 1][Math.floor(hash(i, 5) * 3)], x, y, cs, cs);
    }

    // ---------- hazards
    const sensed = opt.fog !== null ? ix.sensed(opt.fog, shown) : null;
    if (opt.showHazards || opt.fog !== null)
      for (const i of r.hazards) {
        if (opt.fog !== null ? !ix.knownHazard(opt.fog, shown, i, sensed!) : !ix.hazardArmed(i, shown)) continue;
        ctx.globalAlpha = opt.fog === null ? 0.75 : 1;
        ctx.drawImage(this.hazard, (i % W) * cs, Math.floor(i / W) * cs, cs, cs);
      }
    ctx.globalAlpha = 1;

    // ---------- dropped coins
    const coins = ix.coinsAt(shown);
    for (let i = 0; i < W * H; i++) {
      const c = coins[i];
      if (c > 0) ctx.drawImage(this.coinSprites[c >= 120 ? 2 : c >= 40 ? 1 : 0], (i % W) * cs, Math.floor(i / W) * cs, cs, cs);
    }

    // ---------- portals: swirling rings, numbered by pair (pairs share a number)
    for (const [cell, [pair]] of ix.portalAt) {
      const [cx, cy] = center(cell % W, Math.floor(cell / W));
      const spin = pos * 2.2 + pair;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, cs * 0.55);
      g.addColorStop(0, "rgba(10,4,24,0.95)"); g.addColorStop(0.55, "rgba(70,30,140,0.8)"); g.addColorStop(1, "rgba(177,140,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, cs * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.strokeStyle = C.portal; ctx.lineWidth = Math.max(1.2, cs * 0.07); ctx.shadowColor = C.portal; ctx.shadowBlur = cs * 0.4;
      for (let k = 0; k < 3; k++) {
        const a0 = spin + (k * Math.PI * 2) / 3;
        ctx.beginPath(); ctx.arc(cx, cy, cs * (0.26 + k * 0.05), a0, a0 + Math.PI * 0.9); ctx.stroke();
      }
      ctx.restore();
      if (cs >= 14) {
        ctx.fillStyle = "#efe6ff"; ctx.font = `700 ${Math.round(cs * 0.3)}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(pair + 1), cx, cy + 1);
      }
    }

    // ---------- vaults: turret range ring + base sprite + pulsing core
    r.vaults.forEach(([vx, vy], p) => {
      const alive = T1.alive[p] && (f >= 0.5 || T0.alive[p]);
      const [cx, cy] = center(vx, vy), rr = (r.config.turret_range + 0.5) * cs;
      if (alive) {
        ctx.save();
        ctx.strokeStyle = rgba(PLAYER_COLORS[p], 0.45); ctx.fillStyle = rgba(PLAYER_COLORS[p], 0.06);
        ctx.setLineDash([cs * 0.25, cs * 0.18]); ctx.lineWidth = Math.max(1, cs * 0.06);
        ctx.beginPath(); ctx.moveTo(cx, cy - rr); ctx.lineTo(cx + rr, cy); ctx.lineTo(cx, cy + rr); ctx.lineTo(cx - rr, cy); ctx.closePath();
        ctx.fill(); ctx.stroke(); ctx.restore();
      }
      const s = cs * 1.9;
      ctx.save();
      if (!alive) { ctx.filter = "grayscale(1) brightness(0.6)"; ctx.globalAlpha = 0.7; }
      ctx.drawImage(this.vaults[p], cx - s / 2, cy - s / 2, s, s);
      ctx.restore();
      if (alive) {
        const pulse = 0.5 + 0.5 * Math.sin(pos * Math.PI * 2 * 0.5 + p);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, cs * (0.9 + pulse * 0.3));
        g.addColorStop(0, rgba(PLAYER_COLORS[p], 0.35 * pulse)); g.addColorStop(1, rgba(PLAYER_COLORS[p], 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, cs * 1.2, 0, Math.PI * 2); ctx.fill();
      }
    });

    // ---------- rovers (interpolated position, heading and hp)
    const prev = new Map<number, RoverTuple>(T0.rovers.map((x) => [x[0], x]));
    const next = new Map<number, RoverTuple>(f > 0 ? T1.rovers.map((x) => [x[0], x]) : []);
    const vis = opt.fog !== null ? ix.visible(opt.fog, shown) : null;
    const hidden = (rv: RoverTuple) => vis !== null && rv[1] !== opt.fog && !vis[rv[3] * W + rv[2]];
    const mv = ease(phase(f, 0.3, 0.7));
    const warps = new Map<number, [number, number]>();     // rover id -> [entry cell, exit cell]
    for (const e of ev) if (e[0] === "warp") warps.set(e[1], [e[2], e[3]]);
    /** alpha/scale for a rover travelling through a portal: shrinks into the entry, grows out of the exit */
    const warpLook = (id: number): [number, number] => {
      if (!warps.has(id)) return [1, 1];
      const m = phase(f, 0.3, 0.75);
      const k = m < 0.5 ? 1 - ease(clamp01((m - 0.25) / 0.25)) : ease(clamp01((m - 0.5) / 0.3));
      return [Math.max(0.05, k), 0.3 + 0.7 * k];
    };
    const posOf = (id: number): [number, number] | null => {
      const a = prev.get(id), b = next.get(id), w = warps.get(id);
      if (a && w) {
        const m = phase(f, 0.3, 0.75);
        if (m < 0.5) { const ex = w[0] % W, ey = Math.floor(w[0] / W), u = ease(m * 2); return center(a[2] + (ex - a[2]) * u, a[3] + (ey - a[3]) * u); }
        return center(w[1] % W, Math.floor(w[1] / W));
      }
      if (a && b) return center(a[2] + (b[2] - a[2]) * mv, a[3] + (b[3] - a[3]) * mv);
      if (a) return center(a[2], a[3]);
      if (b) return center(b[2], b[3]);
      return null;
    };
    const angleOf = (id: number) => {
      const a0 = ANGLE[ix.headings[k].get(id) ?? 0];
      const h1 = ix.headings[nk].get(id);
      return h1 === undefined || f === 0 ? a0 : lerpAngle(a0, ANGLE[h1], ease(phase(f, 0.22, 0.38)));
    };
    const SCALE = [1, 1, 1.08, 0.86];

    const drawRover = (rv: RoverTuple, cx: number, cy: number, ang: number, alpha: number, scale: number, hp: number) => {
      const p = rv[1], k = rv[6] ?? 0;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy); ctx.rotate(ang); ctx.scale(scale * SCALE[k], scale * SCALE[k]);
      ctx.drawImage(this.rovers[p][k], -cs / 2, -cs / 2, cs, cs);
      const cap = ix.cargoCap(p, k, shown);
      if (rv[5] > 0 && cap > 0) {                                     // cargo fills the hopper / carrier bed
        const fr = Math.min(1, rv[5] / cap);
        const [hx, hy, hw, hh] = k === 2 ? [-0.18, -0.2, 0.36, 0.54] : [-0.15, 0.06, 0.3, 0.2];
        ctx.fillStyle = "rgba(10,10,10,0.75)"; ctx.fillRect(hx * cs, hy * cs, hw * cs, hh * cs);
        const ih = (hh - 0.04) * cs;
        ctx.fillStyle = C.ore; ctx.fillRect((hx + 0.02) * cs, (hy + 0.02) * cs + ih * (1 - fr), (hw - 0.04) * cs, ih * fr);
      }
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(255,255,255,0.92)"; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1;
      shapePath(ctx, p, cx, cy - cs * 0.02, cs * 0.085 * scale); ctx.fill(); ctx.stroke();
      if (rv[7] && cs >= 9) {                                         // stuck in oil this turn
        ctx.fillStyle = "rgba(5,6,10,0.9)"; ctx.strokeStyle = "rgba(160,120,255,0.8)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx + cs * 0.32, cy + cs * 0.3, cs * 0.11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(200,180,255,0.9)"; ctx.font = `700 ${Math.round(cs * 0.16)}px ui-sans-serif, sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("~", cx + cs * 0.32, cy + cs * 0.3);
      }
      const maxHp = ix.maxHp(p, k, shown);
      if (hp < maxHp && cs >= 7) {                                    // hp bar above, only when damaged
        const w = cs * 0.78, x0 = cx - w / 2, y0 = cy - cs * 0.56, fr = Math.max(0, hp / maxHp);
        ctx.fillStyle = "rgba(0,0,0,0.75)"; ctx.fillRect(x0 - 1, y0 - 1, w + 2, Math.max(3, cs * 0.1) + 2);
        ctx.fillStyle = fr > 0.5 ? "#3ddc84" : fr > 0.25 ? "#f5b23c" : "#ff4d5e";
        ctx.fillRect(x0, y0, w * fr, Math.max(3, cs * 0.1));
      }
      ctx.restore();
    };

    const dieCause = new Map<number, string>();
    const hazAt = new Map<number, [number, number]>();
    for (const e of ev) { if (e[0] === "die") dieCause.set(e[1], e[2]); if (e[0] === "haz") hazAt.set(e[1], [e[2], e[3]]); }
    const deathStart = (cause?: string) => (cause === "combat" ? 0.25 : cause === "turret" ? 0.7 : 0.6);

    for (const a of T0.rovers) {
      const b = next.get(a[0]);
      if (f > 0 && !b) {                                              // destroyed during this transition
        if (hidden(a)) continue;
        const h = hazAt.get(a[0]);
        const [cx, cy] = h ? center(...h) : posOf(a[0])!;
        const t0 = deathStart(dieCause.get(a[0]));
        const fade = 1 - phase(f, t0, t0 + 0.15);
        if (fade > 0) drawRover(a, cx, cy, angleOf(a[0]), fade, 1, Math.max(0, a[4]));
        continue;
      }
      if (hidden(b ?? a) && !(b && !hidden(a) && warps.has(a[0]) && phase(f, 0.3, 0.75) < 0.5)) continue;
      const [cx, cy] = posOf(a[0])!;
      const hp = b ? a[4] + (b[4] - a[4]) * phase(f, 0.2, 0.85) : a[4];
      const [wa, ws] = warpLook(a[0]);
      drawRover(b ?? a, cx, cy, angleOf(a[0]), wa, ws, hp);
    }
    for (const b of next.values()) {                                  // spawned: warp in on the vault
      if (prev.has(b[0]) || hidden(b)) continue;
      const g = ease(phase(f, 0.82, 1));
      if (g > 0) drawRover(b, ...center(b[2], b[3]), angleOf(b[0]), g, 0.3 + 0.7 * g, b[4]);
    }

    // ---------- fog of war: low-res mask scaled up for soft edges
    if (vis) {
      if (this.fog.width !== W || this.fog.height !== H) { this.fog.width = W; this.fog.height = H; }
      const fctx = this.fog.getContext("2d")!;
      const img = fctx.createImageData(W, H);
      for (let i = 0; i < W * H; i++) { img.data[i * 4] = 6; img.data[i * 4 + 1] = 9; img.data[i * 4 + 2] = 16; img.data[i * 4 + 3] = vis[i] ? 0 : 205; }
      fctx.putImageData(img, 0, 0);
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      ctx.drawImage(this.fog, 0, 0, W * cs, H * cs);
      ctx.restore();
    }

    // ---------- effects
    if (f > 0) this.effects(ctx, ev, f, cs, prev, next, posOf, vis, center, hazAt);

    // ---------- vignette
    const vg = ctx.createRadialGradient(W * cs / 2, H * cs / 2, Math.min(W, H) * cs * 0.35, W * cs / 2, H * cs / 2, Math.max(W, H) * cs * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W * cs, H * cs);
  }

  private effects(
    ctx: CanvasRenderingContext2D, ev: ReplayEvent[], f: number, cs: number,
    prev: Map<number, RoverTuple>, next: Map<number, RoverTuple>,
    posOf: (id: number) => [number, number] | null, vis: Uint8Array | null,
    center: (x: number, y: number) => [number, number], hazAt: Map<number, [number, number]>,
  ) {
    const r = this.ix.r, W = r.width;
    const ownerOf = (id: number) => (prev.get(id) ?? next.get(id))?.[1] ?? 0;
    const canSee = (x: number, y: number) => !vis || vis[Math.floor(y / cs) * W + Math.floor(x / cs)] === 1;

    const glowLine = (x0: number, y0: number, x1: number, y1: number, color: string, width: number, alpha: number) => {
      ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = "round";
      ctx.shadowColor = color; ctx.shadowBlur = cs * 0.6;
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = width * 0.35;
      ctx.stroke(); ctx.restore();
    };
    const sparks = (x: number, y: number, a: number, color: string, seed: number, n: number, spread: number) => {
      if (!live(a)) return;
      ctx.save(); ctx.globalAlpha = 1 - a; ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = cs * 0.3;
      for (let j = 0; j < n; j++) {
        const ang = hash(seed, j) * Math.PI * 2, d = cs * spread * a * (0.5 + hash(seed, j + 50) * 0.7);
        ctx.beginPath(); ctx.arc(x + Math.cos(ang) * d, y + Math.sin(ang) * d, Math.max(1, cs * 0.06 * (1 - a)), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    };
    const laser = (x0: number, y0: number, x1: number, y1: number, a: number, color: string, seed: number) => {
      if (!live(a)) return;
      const reach = Math.min(1, a * 2.2);
      const hx = x0 + (x1 - x0) * reach, hy = y0 + (y1 - y0) * reach;
      glowLine(x0, y0, hx, hy, color, Math.max(2, cs * 0.14), a < 0.6 ? 1 : (1 - a) / 0.4);
      if (a > 0.4) sparks(x1, y1, (a - 0.4) / 0.6, color, seed, 6, 0.7);
    };
    const explosion = (x: number, y: number, a: number, seed: number) => {
      if (!live(a)) return;
      ctx.save();
      const fr = cs * (0.25 + a * 0.75);
      const g = ctx.createRadialGradient(x, y, 0, x, y, fr);
      g.addColorStop(0, `rgba(255,250,225,${1 - a})`); g.addColorStop(0.35, `rgba(255,170,60,${(1 - a) * 0.9})`);
      g.addColorStop(0.7, `rgba(230,70,30,${(1 - a) * 0.5})`); g.addColorStop(1, "rgba(120,30,10,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, fr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(255,220,180,${(1 - a) * 0.6})`; ctx.lineWidth = Math.max(1, cs * 0.06);
      ctx.beginPath(); ctx.arc(x, y, cs * (0.3 + a * 1.1), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      sparks(x, y, a, C.fire, seed, 10, 1.3);
      ctx.save(); ctx.globalAlpha = (1 - a) * 0.9; ctx.fillStyle = "#2a2f3a";      // debris
      for (let j = 0; j < 6; j++) {
        const ang = hash(seed, j + 99) * Math.PI * 2, d = cs * a * (0.4 + hash(seed, j + 7) * 0.8);
        ctx.save(); ctx.translate(x + Math.cos(ang) * d, y + Math.sin(ang) * d); ctx.rotate(a * 6 + j);
        ctx.fillRect(-cs * 0.05, -cs * 0.05, cs * 0.1, cs * 0.1); ctx.restore();
      }
      ctx.restore();
    };
    const ring = (x: number, y: number, a: number, color: string, maxR = 1.2) => {
      if (!live(a)) return;
      ctx.save(); ctx.globalAlpha = 1 - a; ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, cs * 0.1 * (1 - a));
      ctx.shadowColor = color; ctx.shadowBlur = cs * 0.4;
      ctx.beginPath(); ctx.arc(x, y, cs * (0.2 + a * maxR), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    };
    const stream = (x0: number, y0: number, x1: number, y1: number, a: number, color: string, seed: number, n = 6) => {
      if (!live(a)) return;
      const nx = -(y1 - y0), ny = x1 - x0, len = Math.hypot(nx, ny) || 1;
      ctx.save(); ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = cs * 0.35;
      for (let j = 0; j < n; j++) {
        const t = clamp01((a - j * 0.07) / 0.55);
        if (t <= 0 || t >= 1) continue;
        const bend = (hash(seed, j) - 0.5) * cs * 1.6;
        const mx = (x0 + x1) / 2 + (nx / len) * bend, my = (y0 + y1) / 2 + (ny / len) * bend;
        const u = ease(t);
        const px = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1;
        const py = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1;
        ctx.globalAlpha = Math.sin(Math.PI * t);
        ctx.beginPath(); ctx.arc(px, py, Math.max(1.5, cs * 0.09), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    };
    const floatText = (txt: string, x: number, y: number, a: number, color: string, size = 0.5) => {
      if (!live(a)) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.sin(Math.PI * a) * 1.6);
      ctx.font = `800 ${Math.max(11, Math.round(cs * size))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const ty = y - cs * 0.3 - ease(a) * cs * 1.1, w = ctx.measureText(txt).width + cs * 0.35, h = Math.max(14, cs * size * 1.35);
      ctx.fillStyle = "rgba(10,13,20,0.82)"; roundRect(ctx, x - w / 2, ty - h / 2, w, h, h / 2); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = color; ctx.fillText(txt, x, ty + 1);
      ctx.restore();
    };

    for (const e of ev) {
      switch (e[0]) {
        case "atk": {
          const a = prev.get(e[1]), t = prev.get(e[2]);
          if (!a || !t) break;
          const [x0, y0] = center(a[2], a[3]), [x1, y1] = center(t[2], t[3]);
          if (canSee(x0, y0) || canSee(x1, y1)) laser(x0, y0, x1, y1, phase(f, 0, 0.4), PLAYER_COLORS[a[1]], e[1] * 7 + e[2]);
          break;
        }
        case "die": {
          const a = prev.get(e[1]);
          if (!a) break;
          const t0 = e[2] === "combat" ? 0.25 : e[2] === "turret" ? 0.7 : 0.6;
          const h = hazAt.get(e[1]);
          const [x, y] = h ? center(...h) : posOf(e[1]) ?? center(a[2], a[3]);
          if (canSee(x, y)) explosion(x, y, phase(f, t0, t0 + 0.4), e[1]);
          break;
        }
        case "haz": {
          const [x, y] = center(e[2], e[3]);
          if (!canSee(x, y)) break;
          ring(x, y, phase(f, 0.45, 0.8), C.hazard, 1.4);
          sparks(x, y, phase(f, 0.45, 0.75), C.hazard, e[1] + 3, 8, 1);
          floatText(`-${r.config.hazard_damage}`, x, y, phase(f, 0.5, 1), C.hazard, 0.42);
          break;
        }
        case "turret": {
          const [vx, vy] = r.vaults[e[1]];
          const [x0, y0] = center(vx, vy), [x1, y1] = posOf(e[2]) ?? center(vx, vy);
          if (canSee(x1, y1)) laser(x0, y0, x1, y1, phase(f, 0.55, 0.9), "#ff8a8a", e[2] * 13);
          break;
        }
        case "dep": {
          const p = ownerOf(e[1]), [vx, vy] = center(...r.vaults[p]), src = posOf(e[1]) ?? [vx, vy];
          if (!canSee(vx, vy)) break;
          stream(src[0], src[1], vx, vy, phase(f, 0.68, 0.95), C.ore, e[1], 5);
          floatText(`+${e[2]}`, vx, vy, phase(f, 0.78, 1), C.ore);
          break;
        }
        case "raid": {
          const [vx, vy] = center(...r.vaults[e[2]]), dst = posOf(e[1]) ?? [vx, vy];
          if (!canSee(vx, vy)) break;
          stream(vx, vy, dst[0], dst[1], phase(f, 0.68, 0.95), PLAYER_COLORS[ownerOf(e[1])], e[1] + 1, 7);
          floatText(`RAID -${e[3]}`, vx, vy, phase(f, 0.72, 1), C.hazard, 0.42);
          break;
        }
        case "warp": {
          for (const cell of [e[2], e[3]]) {
            const [x, y] = center(cell % W, Math.floor(cell / W));
            if (canSee(x, y)) ring(x, y, phase(f, cell === e[2] ? 0.4 : 0.5, cell === e[2] ? 0.7 : 0.85), C.portal, 0.9);
          }
          break;
        }
        case "pick": {
          const at = posOf(e[1]);
          if (!at || !canSee(...at)) break;
          sparks(at[0], at[1], phase(f, 0.5, 0.8), C.coin, e[1] + 77, 8, 0.8);
          floatText(`+${e[2]}`, at[0], at[1], phase(f, 0.55, 0.95), C.coin, 0.4);
          break;
        }
        case "scan": {
          const at = posOf(e[1]);
          if (!at || !canSee(...at)) break;
          const a = phase(f, 0.45, 0.95);
          if (live(a)) {
            const R = cs * (r.config.scan_radius + 0.5) * ease(a);
            ctx.save(); ctx.globalAlpha = (1 - a) * 0.9; ctx.strokeStyle = PLAYER_COLORS[e[2]]; ctx.lineWidth = Math.max(1.5, cs * 0.08);
            ctx.shadowColor = PLAYER_COLORS[e[2]]; ctx.shadowBlur = cs * 0.5;
            ctx.beginPath(); ctx.arc(at[0], at[1], R, 0, Math.PI * 2); ctx.stroke();
            const g = ctx.createRadialGradient(at[0], at[1], R * 0.6, at[0], at[1], R);
            g.addColorStop(0, rgba(PLAYER_COLORS[e[2]], 0)); g.addColorStop(1, rgba(PLAYER_COLORS[e[2]], 0.12 * (1 - a)));
            ctx.fillStyle = g; ctx.fill(); ctx.restore();
          }
          break;
        }
        case "xfer": {
          const a = posOf(e[1]), b = posOf(e[2]);
          if (!a || !b || !(canSee(...a) || canSee(...b))) break;
          stream(a[0], a[1], b[0], b[1], phase(f, 0.55, 0.8), C.ore, e[1] * 3 + 1, 4);
          floatText(`→${e[3]}`, b[0], b[1], phase(f, 0.62, 0.95), C.ore, 0.36);
          break;
        }
        case "spawn": {
          const b = next.get(e[1]);
          if (!b) break;
          const [x, y] = center(b[2], b[3]);
          if (!canSee(x, y)) break;
          const a = phase(f, 0.75, 1);
          if (live(a)) {
            ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * a) * 0.8;
            const g = ctx.createLinearGradient(0, y - cs * 2.2, 0, y);
            g.addColorStop(0, rgba(PLAYER_COLORS[e[2]], 0)); g.addColorStop(1, "rgba(255,255,255,0.9)");
            ctx.fillStyle = g; ctx.fillRect(x - cs * 0.18, y - cs * 2.2, cs * 0.36, cs * 2.2);
            ctx.restore();
          }
          ring(x, y, a, PLAYER_COLORS[e[2]], 0.8);
          break;
        }
        case "up": {
          const [x, y] = center(...r.vaults[e[1]]);
          if (!canSee(x, y)) break;
          ring(x, y, phase(f, 0, 0.5), PLAYER_COLORS[e[1]], 1.6);
          floatText(`▲ ${UP_NAMES.find((u) => u === e[2]) ?? e[2]} ${e[3]}`, x, y - cs * 0.5, phase(f, 0, 0.9), C.text, 0.42);
          break;
        }
        case "elim": {
          const [x, y] = center(...r.vaults[e[1]]);
          explosion(x, y, phase(f, 0, 0.9), 999 + e[1]);
          ring(x, y, phase(f, 0.1, 1), PLAYER_COLORS[e[1]], 3);
          break;
        }
      }
    }
  }
}

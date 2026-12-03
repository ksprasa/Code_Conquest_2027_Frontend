/**
 * Decoder for the engine's replay.json (written by Game::replay_json() in Engine/engine/game.hpp).
 * Keep these types in sync with the engine if the format changes.
 */

/** [id, owner, x, y, hp, cargo, class, stuck] — class indexes Replay.classes; stuck = 1 if it entered oil */
export type RoverTuple = [number, number, number, number, number, number, number, number];

/** Events recorded during a turn's resolution, in engine order. */
export type ReplayEvent =
  | ["up", number, string, number]     // player, upgrade name, new level
  | ["atk", number, number]            // attacker id, target id
  | ["die", number, string]            // rover id, cause: combat | hazard | turret
  | ["warp", number, number, number]   // rover id, entry portal cell, exit portal cell
  | ["haz", number, number, number]    // rover id, x, y (the mine is gone afterwards)
  | ["pick", number, number]           // rover id, coins picked up
  | ["scan", number, number]           // rover id, player
  | ["xfer", number, number, number]   // giver id, receiver id, amount
  | ["turret", number, number]         // vault owner, rover id
  | ["dep", number, number]            // rover id, amount
  | ["raid", number, number, number]   // rover id, victim player, amount
  | ["spawn", number, number, string]  // rover id, owner, class name
  | ["elim", number, string];          // player, reason

export interface ReplayTurn {
  t: number;
  rovers: RoverTuple[];
  banks: number[];
  levels: number[][]; // per player: [CARGO, DRILL, ARMOR, WEAPON, SENSOR]
  alive: number[];
  ore: [number, number][];   // [cell index, new value] changes since the previous turn
  coins: [number, number][]; // same, for dropped coins
  events: ReplayEvent[];
}

export interface ReplayResultPlayer {
  index: number; name: string; rank: number; score: number; eliminated: boolean; reason: string;
  timeouts: number; max_ms: number; avg_ms: number; rovers: number; mined: number; deposited: number;
  raided: number; raided_from: number; picked: number; transferred: number;
  kills: number; lost: number; spawned: number; scans: number; levels: number[];
}

export interface Replay {
  format: "code-conquest-replay";
  version: number;
  seed: number;
  width: number;
  height: number;
  num_players: number;
  players: string[];
  classes: string[];          // ["STANDARD", "MINER", "CARRIER", "SCOUT"]
  config: Record<string, number>;
  rock: string;               // "0"/"1" per cell, row-major
  oil: number[];              // cells
  portals: [number, number][]; // pairs of cells
  hazards: number[];          // mines at the start of the game
  vaults: [number, number][];
  ore: number[];              // initial ore per cell
  turns: ReplayTurn[];
  result: { seed: number; turns_played: number; winner: number; players: ReplayResultPlayer[] };
}

export const UP_NAMES = ["CARGO", "DRILL", "ARMOR", "WEAPON", "SENSOR"] as const;
export const CARGO = 0, ARMOR = 2, SENSOR = 4;
export const CLASS_NAMES = ["STANDARD", "MINER", "CARRIER", "SCOUT"] as const;
export const CLASS_SHORT = ["Standard", "Miner", "Carrier", "Scout"];

export function parseReplay(text: string): Replay {
  let r: Replay;
  try { r = JSON.parse(text); } catch { throw new Error("file is not valid JSON"); }
  if (!r || r.format !== "code-conquest-replay") throw new Error("not a Code Conquest replay (missing format tag)");
  if (r.version !== 2) throw new Error(`replay version ${r.version} is not supported; re-run the match with the current engine`);
  if (!Array.isArray(r.turns) || r.turns.length === 0) throw new Error("replay has no turns");
  if (r.rock.length !== r.width * r.height) throw new Error("map size does not match rock data");
  return r;
}

export interface ClassStats { cost: number; hp: number; cargo: number; mine: number; attack: number; vision: number; sense: number }

/** Values keyed per turn, stored as keyframes + per-turn diffs (ore and coins). */
class DiffSeries {
  private keys: number[][] = [];
  private cache: { t: number; v: number[] } | null = null;
  static readonly EVERY = 50;
  constructor(initial: number[], private diffs: [number, number][][]) {
    const v = initial.slice();
    diffs.forEach((d, i) => {
      for (const [idx, x] of d) v[idx] = x;
      if (i % DiffSeries.EVERY === 0) this.keys.push(v.slice());
    });
  }
  at(t: number): number[] {
    t = Math.max(0, Math.min(this.diffs.length - 1, Math.floor(t)));
    if (this.cache?.t === t) return this.cache.v;
    const k = Math.floor(t / DiffSeries.EVERY);
    const v = this.keys[k].slice();
    for (let i = k * DiffSeries.EVERY + 1; i <= t; i++) for (const [idx, x] of this.diffs[i]) v[idx] = x;
    this.cache = { t, v };
    return v;
  }
}

/** Pre-computed lookups for a replay. */
export class ReplayIndex {
  private ore: DiffSeries;
  private coins: DiffSeries;
  readonly oilSet: Set<number>;
  readonly hazardSet: Set<number>;
  /** portalAt.get(cell) = [pair index, partner cell] */
  readonly portalAt = new Map<number, [number, number]>();
  /** hazardGoneAt.get(cell) = turn the mine detonated */
  readonly hazardGoneAt = new Map<number, number>();
  /** revealedAt[p].get(cell) = first turn player p scanned that mine */
  readonly revealedAt: Map<number, number>[];
  /** portalKnownAt[p].get(pair) = first turn player p went through that portal */
  readonly portalKnownAt: Map<number, number>[];
  /** headings[t].get(roverId) = facing direction at turn t (0=N 1=E 2=S 3=W) */
  readonly headings: Map<number, number>[] = [];

  constructor(readonly r: Replay) {
    const W = r.width, H = r.height, C = r.config;
    this.ore = new DiffSeries(r.ore, r.turns.map((t) => t.ore));
    this.coins = new DiffSeries(new Array(W * H).fill(0), r.turns.map((t) => t.coins));
    this.oilSet = new Set(r.oil);
    this.hazardSet = new Set(r.hazards);
    r.portals.forEach(([a, b], k) => { this.portalAt.set(a, [k, b]); this.portalAt.set(b, [k, a]); });
    this.revealedAt = r.players.map(() => new Map());
    this.portalKnownAt = r.players.map(() => new Map());

    r.turns.forEach((t, i) => {
      const now = new Map(t.rovers.map((rv) => [rv[0], rv]));
      const owner = new Map((i > 0 ? r.turns[i - 1].rovers : []).concat(t.rovers).map((rv) => [rv[0], rv[1]]));
      for (const e of t.events) {
        if (e[0] === "haz") this.hazardGoneAt.set(e[3] * W + e[2], i);
        else if (e[0] === "warp") {
          const p = owner.get(e[1]), pair = this.portalAt.get(e[2])?.[0];
          if (p !== undefined && pair !== undefined && !this.portalKnownAt[p].has(pair)) this.portalKnownAt[p].set(pair, i);
        } else if (e[0] === "scan") {
          const rv = now.get(e[1]);
          if (!rv) continue;
          const s = C.scan_radius;
          for (let dy = -s; dy <= s; dy++) for (let dx = -s; dx <= s; dx++) {
            const x = rv[2] + dx, y = rv[3] + dy, cell = y * W + x;
            if (dx * dx + dy * dy <= s * s + s && x >= 0 && y >= 0 && x < W && y < H && this.hazardSet.has(cell) && !this.revealedAt[e[2]].has(cell))
              this.revealedAt[e[2]].set(cell, i);
          }
        }
      }
    });

    // Facing direction of every rover at every turn: last move, else toward the centre.
    let cur = new Map<number, number>();
    const prevPos = new Map<number, [number, number]>();
    for (const t of r.turns) {
      const nxt = new Map<number, number>();
      const warped = new Set(t.events.filter((e) => e[0] === "warp").map((e) => e[1] as number));
      for (const rv of t.rovers) {
        const p = prevPos.get(rv[0]);
        let d = cur.get(rv[0]);
        if (p && !warped.has(rv[0]) && (p[0] !== rv[2] || p[1] !== rv[3])) d = rv[2] > p[0] ? 1 : rv[2] < p[0] ? 3 : rv[3] > p[1] ? 2 : 0;
        if (d === undefined) {
          const dx = W / 2 - rv[2], dy = H / 2 - rv[3];
          d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
        }
        nxt.set(rv[0], d);
      }
      prevPos.clear();
      for (const rv of t.rovers) prevPos.set(rv[0], [rv[2], rv[3]]);
      cur = nxt;
      this.headings.push(nxt);
    }
  }

  oreAt(t: number) { return this.ore.at(t); }
  coinsAt(t: number) { return this.coins.at(t); }
  /** Is the mine on this cell still armed at turn t? */
  hazardArmed(cell: number, t: number) {
    if (!this.hazardSet.has(cell)) return false;
    const g = this.hazardGoneAt.get(cell);
    return g === undefined || g > t;
  }

  cls(c: number): ClassStats {
    const C = this.r.config, n = ["", "miner", "carrier", "scout"][c];
    if (!n) return { cost: C.spawn_cost, hp: 100, cargo: 100, mine: 100, attack: 100, vision: 0, sense: 0 };
    return { cost: C[`${n}_cost`], hp: C[`${n}_hp`], cargo: C[`${n}_cargo`], mine: C[`${n}_mine`], attack: C[`${n}_attack`], vision: C[`${n}_vision`], sense: C[`${n}_sense`] };
  }
  private lvl(p: number, t: number, u: number) { return this.r.turns[t].levels[p][u]; }
  vision(p: number, c: number, t: number) { const C = this.r.config; return C.base_vision + C.up_vision * this.lvl(p, t, SENSOR) + this.cls(c).vision; }
  sense(p: number, c: number, t: number) { const C = this.r.config; return C.base_sense + C.up_sense * this.lvl(p, t, SENSOR) + this.cls(c).sense; }
  maxHp(p: number, c: number, t: number) { const C = this.r.config; return Math.max(1, Math.floor(((C.base_hp + C.up_hp * this.lvl(p, t, ARMOR)) * this.cls(c).hp) / 100)); }
  cargoCap(p: number, c: number, t: number) { const C = this.r.config; return Math.floor(((C.base_cargo + C.up_cargo * this.lvl(p, t, CARGO)) * this.cls(c).cargo) / 100); }

  /** Cells player p can see at turn t (same rule as Game::visible in the engine). */
  visible(p: number, t: number): Uint8Array { return this.disc(p, t, false); }
  sensed(p: number, t: number): Uint8Array { return this.disc(p, t, true); }
  /** Mines player p knows about at turn t: armed, and sensed now or scanned earlier. */
  knownHazard(p: number, t: number, cell: number, sensed: Uint8Array) {
    if (!this.hazardArmed(cell, t)) return false;
    const at = this.revealedAt[p].get(cell);
    return sensed[cell] === 1 || (at !== undefined && at <= t);
  }
  portalKnown(p: number, pair: number, t: number) { const at = this.portalKnownAt[p].get(pair); return at !== undefined && at <= t; }

  private disc(p: number, t: number, useSense: boolean): Uint8Array {
    const { width: W, height: H } = this.r;
    const v = new Uint8Array(W * H);
    const mark = (x0: number, y0: number, r: number) => {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = x0 + dx, y = y0 + dy;
        if (dx * dx + dy * dy <= r * r + r && x >= 0 && y >= 0 && x < W && y < H) v[y * W + x] = 1;
      }
    };
    const rad = (c: number) => (useSense ? this.sense(p, c, t) : this.vision(p, c, t));
    const [vx, vy] = this.r.vaults[p];
    mark(vx, vy, rad(0));
    for (const rv of this.r.turns[t].rovers) if (rv[1] === p) mark(rv[2], rv[3], rad(rv[6]));
    return v;
  }
}

/**
 * Small hand-scripted scenarios that teach one rule each, played by <MiniReplay> on the docs pages.
 * They produce the same Replay format the engine writes, so the real renderer draws them.
 *
 * DEFAULT_CONFIG mirrors Engine/engine/config.hpp; update it when the defaults change.
 * The builder is not a simulator: each script states what happens, in engine order.
 */
import type { Replay, ReplayEvent, ReplayTurn, RoverTuple } from "./replay";

export const DEFAULT_CONFIG: Record<string, number> = {
  width: 32, height: 32, max_turns: 300, rock_pct: 45, hazard_pct: 4, ore_clusters: 7, ore_peak: 140, oil_pct: 3, portal_pairs: 1,
  start_bank: 100, start_rovers: 2, spawn_cost: 100, max_rovers: 40, base_hp: 100, base_cargo: 60, base_mine: 10, base_attack: 20,
  base_vision: 4, base_sense: 0, attack_range: 1, transfer_range: 1,
  miner_cost: 115, miner_hp: 80, miner_cargo: 140, miner_mine: 200, miner_attack: 50, miner_vision: 0, miner_sense: 0,
  carrier_cost: 75, carrier_hp: 120, carrier_cargo: 300, carrier_mine: 0, carrier_attack: 50, carrier_vision: 0, carrier_sense: 0,
  scout_cost: 70, scout_hp: 60, scout_cargo: 50, scout_mine: 50, scout_attack: 50, scout_vision: 3, scout_sense: 2,
  max_level: 3, up_cost_1: 150, up_cost_2: 300, up_cost_3: 600, up_hp: 40, up_cargo: 30, up_mine: 5, up_attack: 10, up_vision: 1, up_sense: 1,
  hazard_damage: 60, scan_cost: 25, scan_radius: 6, turret_damage: 10, turret_range: 2, salvage_pct: 0, bounty_pct: 60, raid_rate: 25,
  deposit_range: 1, turn_ms: 250, init_ms: 3000, max_strikes: 3,
};

const CLS = { STANDARD: 0, MINER: 1, CARRIER: 2, SCOUT: 3 } as const;
type ClsName = keyof typeof CLS;
const DIR: Record<string, [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };

export interface Demo { replay: Replay; notes: string[]; fog?: number }

/**
 * Map legend: '.' ground  '#' rock  '~' oil  'x' mine  'o' ore 80  'O' ore 200  'A'/'B' vaults of team 0/1
 * '1'..'9' portals (each digit appears exactly twice).
 */
class Builder {
  W: number; H: number; rock = ""; oil: number[] = []; hazards: number[] = []; portals: [number, number][] = [];
  vaults: [number, number][] = [];
  ore: number[]; coins: number[]; prevOre: number[]; prevCoins: number[];
  rovers = new Map<number, RoverTuple>();
  banks: number[]; levels: number[][]; alive: number[];
  turns: ReplayTurn[] = []; notes: string[] = []; ev: ReplayEvent[] = [];
  armed = new Set<number>(); partner = new Map<number, number>();
  C = DEFAULT_CONFIG;

  constructor(map: string[], banks: number[] = [100, 100]) {
    this.H = map.length; this.W = map[0].length;
    this.ore = new Array(this.W * this.H).fill(0); this.coins = new Array(this.W * this.H).fill(0);
    const vault: Record<string, [number, number]> = {};
    const portal: Record<string, number> = {};
    map.forEach((row, y) => [...row].forEach((ch, x) => {
      const i = y * this.W + x;
      this.rock += ch === "#" ? "1" : "0";
      if (ch === "~") this.oil.push(i);
      if (ch === "x") { this.hazards.push(i); this.armed.add(i); }
      if (ch === "o") this.ore[i] = 80;
      if (ch === "O") this.ore[i] = 200;
      if (ch === "A" || ch === "B") vault[ch] = [x, y];
      if (/[1-9]/.test(ch)) {
        if (portal[ch] === undefined) portal[ch] = i;
        else { this.portals.push([portal[ch], i]); this.partner.set(portal[ch], i); this.partner.set(i, portal[ch]); }
      }
    }));
    this.vaults = [vault.A ?? [0, 0], vault.B ?? [this.W - 1, this.H - 1]];
    this.banks = banks.slice(); this.levels = banks.map(() => [0, 0, 0, 0, 0]); this.alive = banks.map(() => 1);
    this.prevOre = this.ore.slice(); this.prevCoins = this.coins.slice();
  }

  private stat(cls: number, key: "hp" | "cargo" | "mine" | "attack") {
    const n = ["", "miner", "carrier", "scout"][cls];
    const pct = n ? this.C[`${n}_${key}`] : 100;
    const base = { hp: this.C.base_hp, cargo: this.C.base_cargo, mine: this.C.base_mine, attack: this.C.base_attack }[key];
    return Math.floor((base * pct) / 100);
  }
  private r(id: number) { const r = this.rovers.get(id); if (!r) throw new Error(`demo: no rover ${id}`); return r; }

  rover(id: number, owner: number, x: number, y: number, o: { cls?: ClsName; hp?: number; cargo?: number } = {}) {
    const c = CLS[o.cls ?? "STANDARD"];
    this.rovers.set(id, [id, owner, x, y, o.hp ?? this.stat(c, "hp"), o.cargo ?? 0, c, 0]);
    return this;
  }

  /** Record a turn. fn performs that turn's actions, in engine order. */
  turn(note: string, fn: () => void = () => {}) {
    for (const r of this.rovers.values()) r[7] = 0;
    fn();
    this.snapshot(note);
    return this;
  }
  start(note: string) { this.snapshot(note); return this; }

  private snapshot(note: string) {
    const diff = (now: number[], prev: number[]) => {
      const d: [number, number][] = [];
      now.forEach((v, i) => { if (v !== prev[i]) d.push([i, v]); });
      prev.splice(0, prev.length, ...now);
      return d;
    };
    this.turns.push({
      t: this.turns.length, rovers: [...this.rovers.values()].map((r) => [...r] as RoverTuple),
      banks: this.banks.slice(), levels: this.levels.map((l) => l.slice()), alive: this.alive.slice(),
      ore: diff(this.ore, this.prevOre), coins: diff(this.coins, this.prevCoins), events: this.ev,
    });
    this.ev = [];
    this.notes.push(note);
  }

  move(id: number, d: keyof typeof DIR) {
    const r = this.r(id), [dx, dy] = DIR[d];
    r[2] += dx; r[3] += dy;
    let c = r[3] * this.W + r[2];
    const exit = this.partner.get(c);
    if (exit !== undefined) { this.ev.push(["warp", id, c, exit]); r[2] = exit % this.W; r[3] = Math.floor(exit / this.W); c = exit; }
    if (this.oil.includes(c)) r[7] = 1;
    if (this.armed.has(c)) {
      this.armed.delete(c);
      r[4] -= this.C.hazard_damage;
      this.ev.push(["haz", id, r[2], r[3]]);
      if (r[4] <= 0) this.kill(id, "hazard");
    }
  }
  mine(id: number) {
    const r = this.r(id), c = r[3] * this.W + r[2];
    const cap = this.stat(r[6], "cargo") - r[5], g = Math.min(this.stat(r[6], "mine"), this.ore[c], cap);
    r[5] += g; this.ore[c] -= g;
  }
  deposit(id: number) { const r = this.r(id); this.ev.push(["dep", id, r[5]]); this.banks[r[1]] += r[5]; r[5] = 0; }
  pick(id: number) {
    const r = this.r(id), c = r[3] * this.W + r[2], g = Math.min(this.coins[c], this.stat(r[6], "cargo") - r[5]);
    this.coins[c] -= g; r[5] += g; this.ev.push(["pick", id, g]);
  }
  give(id: number, to: number, n?: number) {
    const a = this.r(id), b = this.r(to), g = Math.min(n ?? a[5], a[5], this.stat(b[6], "cargo") - b[5]);
    a[5] -= g; b[5] += g; this.ev.push(["xfer", id, to, g]);
  }
  scan(id: number) { const r = this.r(id); this.banks[r[1]] -= this.C.scan_cost; this.ev.push(["scan", id, r[1]]); }
  attack(id: number, target: number) {
    const a = this.r(id), t = this.r(target);
    this.ev.push(["atk", id, target]);
    t[4] -= this.stat(a[6], "attack");
  }
  /** After all attacks of a turn: remove the dead, pay bounties to `killer`. */
  resolve(killer?: number) {
    for (const r of [...this.rovers.values()]) if (r[4] <= 0) {
      if (killer !== undefined) this.banks[killer] += Math.floor(([this.C.spawn_cost, this.C.miner_cost, this.C.carrier_cost, this.C.scout_cost][r[6]] * this.C.bounty_pct) / 100);
      this.kill(r[0], "combat");
    }
  }
  kill(id: number, cause: string) {
    const r = this.r(id);
    this.coins[r[3] * this.W + r[2]] += r[5];
    this.rovers.delete(id);
    this.ev.push(["die", id, cause]);
  }
  turret(owner: number, id: number) { this.r(id)[4] -= this.C.turret_damage; this.ev.push(["turret", owner, id]); }
  raid(id: number, victim: number) {
    const r = this.r(id), g = Math.min(this.C.raid_rate, this.banks[victim], this.stat(r[6], "cargo") - r[5]);
    this.banks[victim] -= g; r[5] += g; this.ev.push(["raid", id, victim, g]);
  }
  spawn(id: number, owner: number, cls: ClsName) {
    const [x, y] = this.vaults[owner], c = CLS[cls];
    this.banks[owner] -= [this.C.spawn_cost, this.C.miner_cost, this.C.carrier_cost, this.C.scout_cost][c];
    this.rovers.set(id, [id, owner, x, y, this.stat(c, "hp"), 0, c, 0]);
    this.ev.push(["spawn", id, owner, cls]);
  }

  build(fog?: number): Demo {
    const players = this.banks.map((_, p) => ["Blue", "Orange", "Teal", "Pink"][p]);
    const replay: Replay = {
      format: "code-conquest-replay", version: 2, seed: 0, width: this.W, height: this.H, num_players: players.length, players,
      classes: ["STANDARD", "MINER", "CARRIER", "SCOUT"], config: { ...this.C, width: this.W, height: this.H, max_turns: this.turns.length - 1 },
      rock: this.rock, oil: this.oil, portals: this.portals, hazards: this.hazards, vaults: this.vaults,
      ore: this.turns.length ? this.oreAtStart : this.ore, turns: this.turns,
      result: { seed: 0, turns_played: this.turns.length - 1, winner: -1, players: [] },
    };
    return { replay, notes: this.notes, fog };
  }
  oreAtStart: number[] = [];
  init() { this.oreAtStart = this.ore.slice(); return this; }
}

const make = (map: string[], banks?: number[]) => new Builder(map, banks).init();
const repeat = (n: number, f: (k: number) => void) => { for (let k = 0; k < n; k++) f(k); };

// ---------------------------------------------------------------------------------------------- the clips

function mining(): Demo {
  const b = make([
    "..........",
    ".A..oO....",
    "....oO....",
    "..........",
  ]).rover(1, 0, 2, 1).rover(2, 0, 2, 2, { cls: "MINER" });
  b.start("A Standard rover and a Miner leave the vault.");
  b.turn("Both drive toward the ore.", () => { b.move(1, "E"); b.move(2, "E"); });
  b.turn("Each parks on an ore tile.", () => { b.move(1, "E"); b.move(2, "E"); });
  repeat(3, (k) => b.turn(`X: mining. The Standard gets 10 a turn, the Miner 20. (turn ${k + 1})`, () => { b.mine(1); b.mine(2); }));
  b.turn("The Miner already has 60 and heads home.", () => { b.mine(1); b.move(2, "W"); });
  b.turn("", () => { b.mine(1); b.move(2, "W"); });
  b.turn("Within 1 tile of the vault, cargo is deposited automatically.", () => { b.mine(1); b.move(2, "N"); b.deposit(2); });
  b.turn("The Standard's 60 cargo took 6 turns of mining to fill.", () => { b.move(1, "W"); b.move(2, "S"); });
  b.turn("Deposit: the bank is your score and your money.", () => { b.move(1, "W"); b.deposit(1); b.move(2, "E"); });
  return b.build();
}

function transfer(): Demo {
  const b = make([
    "...........",
    "........OO.",
    ".A......OO.",
    "...........",
  ]).rover(1, 0, 8, 2, { cls: "MINER" }).rover(2, 0, 5, 2, { cls: "CARRIER" });
  b.start("A Miner sits on rich ore; a Carrier (180 cargo, can't mine) is on its way.");
  b.turn("The Miner mines 20 a turn.", () => { b.mine(1); b.move(2, "E"); });
  b.turn("The Carrier pulls up next to it.", () => { b.mine(1); b.move(2, "E"); });
  b.turn("T: the Miner hands its cargo over and keeps working.", () => { b.give(1, 2); });
  repeat(3, () => b.turn("The Miner keeps mining.", () => b.mine(1)));
  b.turn("Hand-off again.", () => b.give(1, 2));
  b.turn("The Carrier hauls everything home in one trip...", () => { b.mine(1); b.move(2, "W"); });
  repeat(3, () => b.turn("...while the Miner keeps mining.", () => { b.mine(1); b.move(2, "W"); }));
  b.turn("The Carrier deposits everything it received.", () => { b.mine(1); b.move(2, "W"); b.deposit(2); });
  return b.build();
}

function oil(): Demo {
  const b = make([
    "..........",
    "...~~.....",
    ".A.~~...O.",
    "...~~.....",
    "..........",
  ]).rover(1, 0, 1, 2).rover(2, 0, 2, 4);
  b.start("Two rovers race to the ore: one straight through the oil, one around it.");
  b.turn("Both move.", () => { b.move(1, "E"); b.move(2, "E"); });
  b.turn("The top rover drives onto oil.", () => { b.move(1, "E"); b.move(2, "E"); });
  b.turn("Stuck: a rover that entered oil can't move on its next turn.", () => { b.move(2, "E"); });
  b.turn("It moves again, onto more oil...", () => { b.move(1, "E"); b.move(2, "E"); });
  b.turn("...and is stuck again.", () => { b.move(2, "E"); });
  b.turn("Off the oil.", () => { b.move(1, "E"); b.move(2, "E"); });
  b.turn("", () => { b.move(1, "E"); b.move(2, "N"); });
  b.turn("The rover that went around the oil reaches the ore first.", () => { b.move(1, "E"); b.move(2, "N"); });
  b.turn("Oil can cover ore tiles too.", () => { b.mine(2); });
  return b.build();
}

function portals(): Demo {
  const b = make([
    ".....#......",
    ".....#......",
    ".A.1.#...1.O",
    ".....#......",
    ".....#......",
  ]).rover(1, 0, 1, 1);
  b.start("A wall of rock splits the map. Portals come in numbered pairs.");
  b.turn("", () => b.move(1, "E"));
  b.turn("", () => b.move(1, "S"));
  b.turn("Step onto portal 1 and come out of its partner, if that tile is free.", () => b.move(1, "E"));
  b.turn("You only learn where a portal leads after one of your rovers has used it.", () => b.move(1, "E"));
  b.turn("", () => b.move(1, "E"));
  b.turn("The rover mines on the far side of the wall.", () => b.mine(1));
  return b.build();
}

function mines(): Demo {
  const b = make([
    "............",
    "..A.........",
    "........x...",
    ".....x......",
    "............",
  ]).rover(1, 0, 3, 3).rover(2, 0, 2, 0, { cls: "SCOUT" });
  b.start("Blue's view. Mines are hidden until you sense or scan them.");
  b.turn("", () => { b.move(1, "E"); });
  b.turn("Boom: a mine deals 60 damage, then it's gone.", () => { b.move(1, "E"); });
  b.turn("R: the Scout scans (25 ore) and reveals every mine within 6 tiles.", () => { b.scan(2); });
  b.turn("The revealed mine now shows on Blue's map.", () => { b.move(1, "E"); b.move(2, "E"); });
  b.turn("", () => { b.move(1, "E"); b.move(2, "S"); });
  b.turn("Scouts also sense mines within 2 tiles on their own.", () => { b.move(1, "E"); b.move(2, "E"); });
  b.turn("", () => { b.move(1, "E"); b.move(2, "E"); });
  return b.build(0);
}

function combat(): Demo {
  const b = make([
    "..........",
    "..........",
    "..........",
    "..........",
  ], [100, 100]).rover(1, 0, 2, 1).rover(2, 0, 3, 2).rover(3, 1, 6, 1, { cargo: 40 });
  b.start("Two Blue Standards meet an Orange rover carrying 40 ore.");
  b.turn("", () => { b.move(1, "E"); b.move(2, "E"); b.move(3, "W"); });
  b.turn("Within 1 tile: attack.", () => { b.move(1, "E"); b.move(2, "E"); });
  b.turn("Attacks land at the same time; 2 attackers deal 40.", () => { b.attack(1, 3); b.attack(2, 3); b.attack(3, 1); b.resolve(0); });
  b.turn("", () => { b.attack(1, 3); b.attack(2, 3); b.attack(3, 1); b.resolve(0); });
  b.turn("Destroyed: Blue earns a 60-ore bounty, and the cargo drops as coins.", () => { b.attack(1, 3); b.attack(2, 3); b.attack(3, 1); b.resolve(0); });
  b.turn("Any rover that stops on coins picks them up.", () => { b.move(1, "E"); b.pick(1); });
  b.turn("", () => { b.move(1, "W"); });
  return b.build();
}

function raid(): Demo {
  const b = make([
    "..........",
    "..........",
    "..A....B..",
    "..........",
  ], [100, 300]).rover(1, 0, 3, 2);
  b.start("Orange has 300 ore in the bank. Blue goes raiding.");
  b.turn("", () => b.move(1, "E"));
  b.turn("Within 2 tiles of a vault, its turret fires: 10 damage a turn.", () => { b.move(1, "E"); b.turret(1, 1); });
  b.turn("", () => { b.move(1, "E"); b.turret(1, 1); });
  b.turn("Standing on the enemy vault steals 25 a turn.", () => { b.move(1, "E"); b.turret(1, 1); b.raid(1, 1); });
  b.turn("", () => { b.turret(1, 1); b.raid(1, 1); });
  b.turn("", () => { b.turret(1, 1); b.raid(1, 1); });
  b.turn("Blue drives away from the vault.", () => { b.move(1, "W"); b.turret(1, 1); });
  b.turn("", () => { b.move(1, "W"); b.turret(1, 1); });
  b.turn("", () => b.move(1, "W"));
  b.turn("Stolen ore counts once it's deposited at home.", () => { b.move(1, "W"); b.deposit(1); });
  return b.build();
}

function classes(): Demo {
  const b = make([
    "..........",
    "..........",
    ".A........",
    "..........",
    "..........",
  ], [500, 100]);
  b.start("Spawn one rover per turn at your vault with S <CLASS>.");
  b.turn("STANDARD (100): balanced, full-strength attack.", () => b.spawn(1, 0, "STANDARD"));
  b.turn("MINER (115): mines twice as fast, carries more, fragile.", () => { b.move(1, "E"); b.spawn(2, 0, "MINER"); });
  b.turn("CARRIER (75): 180 cargo, can't mine.", () => { b.move(1, "E"); b.move(2, "N"); b.spawn(3, 0, "CARRIER"); });
  b.turn("SCOUT (70): vision 7, senses mines, fragile.", () => { b.move(1, "E"); b.move(2, "E"); b.move(3, "S"); b.spawn(4, 0, "SCOUT"); });
  b.turn("", () => { b.move(1, "E"); b.move(2, "E"); b.move(3, "E"); b.move(4, "E"); });
  b.turn("Every class runs the same bot program.", () => { b.move(1, "E"); b.move(2, "E"); b.move(3, "E"); b.move(4, "E"); });
  b.turn("", () => { b.move(1, "E"); b.move(2, "E"); b.move(3, "E"); b.move(4, "E"); });
  return b.build();
}

function vision(): Demo {
  const b = make([
    "..............",
    "..A...........",
    "..............",
    "..........O...",
    "..............",
    "..............",
  ]).rover(1, 0, 3, 2, { cls: "SCOUT" }).rover(5, 1, 13, 5);
  b.start("Blue's view: you only see what is near your rovers and vault.");
  b.turn("", () => b.move(1, "E"));
  b.turn("", () => b.move(1, "E"));
  b.turn("Enemy rovers appear once they're in vision.", () => { b.move(1, "E"); b.move(5, "W"); });
  b.turn("Scouts see 7 tiles instead of 4.", () => { b.move(1, "E"); b.move(5, "N"); });
  b.turn("Only tiles in vision are shown each turn.", () => { b.move(1, "E"); b.move(5, "W"); });
  return b.build(0);
}

function movement(): Demo {
  const b = make([
    ".........",
    "....#....",
    "..A......",
    ".........",
  ]).rover(1, 0, 2, 3).rover(2, 1, 6, 3).rover(3, 0, 4, 2);
  b.start("All moves happen at the same time.");
  b.turn("", () => { b.move(1, "E"); b.move(2, "W"); });
  b.turn("Both want the same tile, so neither moves.", () => {});
  b.turn("Moving into rock is refused.", () => {});
  b.turn("One steps aside and both get through.", () => { b.move(1, "E"); b.move(2, "N"); });
  b.turn("", () => { b.move(1, "E"); b.move(3, "W"); });
  b.turn("", () => { b.move(1, "E"); b.move(2, "W"); b.move(3, "W"); });
  return b.build();
}

export const DEMOS: Record<string, () => Demo> = {
  mining, transfer, oil, portals, mines, combat, raid, classes, vision, movement,
};

# Config reference

Every number in the game. Your bot receives all of them in the `CONFIG` block, so read them instead of hard-coding. The block also has the map-generation and per-level upgrade keys, which aren't listed here.

## Economy

| Key | Default | Meaning |
|---|---|---|
| `start_bank` | 100 | Ore each team starts with |
| `start_rovers` | 2 | Standard rovers each team starts with |
| `spawn_cost` | 100 | Cost of a Standard rover |
| `max_rovers` | 40 | Rovers per team |
| `bounty_pct` | 60 | % of a destroyed rover's cost paid to the killers |
| `raid_rate` | 25 | Ore stolen per turn on an enemy vault |
| `deposit_range` | 1 | Distance from your vault at which cargo is banked |

## Standard rover

| Key | Default |
|---|---|
| `base_hp` | 100 |
| `base_cargo` | 60 |
| `base_mine` | 10 |
| `base_attack` | 20 |
| `base_vision` | 4 |
| `base_sense` | 0 |
| `attack_range` / `transfer_range` | 1 / 1 |

## Classes

`<class>_cost` is in ore; `_hp`, `_cargo`, `_mine` and `_attack` are % of the Standard value; `_vision` and `_sense` are added.

| Class | cost | hp | cargo | mine | attack | vision | sense |
|---|---|---|---|---|---|---|---|
| `miner` | 115 | 80 | 140 | 200 | 50 | +0 | +0 |
| `carrier` | 75 | 120 | 300 | 0 | 50 | +0 | +0 |
| `scout` | 70 | 60 | 50 | 50 | 50 | +3 | +2 |

## Map, hazards and timing

| Key | Default | Meaning |
|---|---|---|
| `width` / `height` | 32 | Map size |
| `max_turns` | 300 | Game length |
| `hazard_damage` | 60 | Mine damage |
| `scan_cost` / `scan_radius` | 25 / 6 | Scans |
| `turret_damage` / `turret_range` | 10 / 2 | Vault turrets |
| `up_cost_1..3` | 150 / 300 / 600 | Upgrade costs |
| `turn_ms` / `init_ms` | 250 / 3000 | Time limits |
| `max_strikes` | 3 | Timeouts tolerated |

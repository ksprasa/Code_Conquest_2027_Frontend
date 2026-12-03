# Bot API

Your program talks to the engine over stdin and stdout, one item per line.

## The conversation

1. The engine starts your program once per game.
2. It sends an `INIT` block; answer with any single line (e.g. `READY`) within **3 seconds**.
3. Every turn it sends a `TURN` block; answer with **one line** within **250 ms**.

> **Warning:** Only commands go to stdout. Print debugging to stderr; it is saved to `logs/`.

## Start of the game

```
INIT <you> <players> <width> <height> <max_turns>
CONFIG <n>
<key> <value>                n lines: every number in the game
VAULTS <players>
<player> <x> <y>
END
```

## Every turn

```
TURN <t>
PLAYERS <n>
<player> <bank> <alive> <CARGO> <DRILL> <ARMOR> <WEAPON> <SENSOR>
ROVERS <n>                   yours, plus enemies you can see
<id> <owner> <x> <y> <hp> <cargo> <CLASS> <stuck>
CELLS <n>                    every tile you can see this turn
<x> <y> <type> <ore> <coins>     type: . open  # rock  ~ oil  P portal  H known mine
PORTALS <n>                  portal pairs you've already been through
<ax> <ay> <bx> <by>
WARNINGS <n>                 why some of last turn's commands didn't work
<text>
END
```

## Your answer

The turn number, then commands separated by `;`:

```
12;S MINER;U DRILL;M 4 N;X 7;A 9 31;T 7 12;R 15
```

## Commands

| Command | What it does |
|---|---|
| `M <id> <dir>` | [Move](/rules/movement) one tile; dir is `N`, `E`, `S` or `W`. |
| `X <id>` | [Mine](/rules/mining) the tile you stand on. |
| `A <id> <target>` | [Attack](/rules/combat) an enemy within 1 tile. |
| `T <id> <target> [amount]` | [Give cargo](/rules/transfers) to your rover within 1 tile. |
| `R <id>` | [Scan](/rules/mines) for mines (25 ore). |
| `S [CLASS]` | [Spawn](/rules/rovers) at your vault. Team command, once per turn. |
| `U <NAME>` | Buy an [upgrade](/rules/upgrades). Team command, once per turn. |

Each rover gets at most one action. Invalid commands are skipped and explained in the next turn's `WARNINGS`.

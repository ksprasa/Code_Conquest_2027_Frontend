# The cq command-line tool

Run matches, check and benchmark your bot, and watch replays, all from the terminal.

## Install

`cq` is in the `tools/` folder of the [starter kit](/downloads/code-conquest-starter-kit.zip). It needs **Python 3.8+** and a C++ compiler (**g++** or clang++) to build the engine. It has no other dependencies.

> **Note:** `cq` and the engine run on **Linux and macOS**. On Windows, use [WSL](https://learn.microsoft.com/windows/wsl/install) and do everything inside it.

```
pip install tools/code_conquest_cli-0.1.0-py3-none-any.whl
cq setup Engine          # once: remember the engine folder and build it
cq doctor                # checks python, compiler, engine and viewer
```

## Your first match

```
cq new mybot             # copy the Python starter bot (or: cq new mybot --lang cpp)
cq run mybot --open      # play it against the Python starter bot and open the replay
```

A bot is a folder with a `bot.cmd` file: one line, the command that starts your program, run inside the folder. `python` and `cpp` stand for the two starter bots. If your bot folder has a `Makefile`, `cq` runs `make` before every match.

## Commands

| Command | What it does |
|---|---|
| `cq new mybot [--lang python\|cpp]` | copy a starter bot into `mybot/` |
| `cq run mybot` | one match against the Python starter bot |
| `cq run mybot --vs cpp` | pick the opponent (`python`, `cpp` or a bot folder) |
| `cq run mybot otherbot` | two bots head to head (give 1, 2 or 4 bots) |
| `cq run mybot -s 7 --size 40x24 --turns 150` | choose the seed, map size and number of turns |
| `cq run mybot --set start_bank=200` | override any [config](/rules/config) value (repeatable) |
| `cq run mybot --open` | open the replay in your browser afterwards |
| `cq bench mybot --vs python --vs cpp -n 20` | 20 seeds from both seats per opponent: wins, losses, draws, win rate, scores, timeouts and which seeds you lost |
| `cq check mybot` | sanity-check before you submit: `bot.cmd` exists and runs, `make` works, two short games, crashes, timeouts, slow turns, engine warnings. Exits with code 1 on problems |
| `cq view [replay.json] [-t TURN]` | open a replay in the viewer (default: your last match); works offline |
| `cq logs [-p 0] [-n 50] [-w]` | your bot's stderr from the last match (`-w`: only engine warnings) |
| `cq matches` | list recent matches in this folder |
| `cq map -s 7 --size 40x24` | print the map for a seed |

## Where things go

Every match is saved under `.cq/matches/<time>_<bots>_s<seed>/` in the folder you ran `cq` from: `replay.json`, `results.json` and `logs/`. Add `.cq/` to your `.gitignore`. Set `NO_COLOR=1` to turn colours off. `cq run --json` prints a machine-readable result.

`cq` finds the engine from `--engine DIR`, then `$CQ_ENGINE`, then the folder saved by `cq setup`, then the current folder and its parents.

## Practising on the tournament maps

The starter kit includes the 20 tournament maps. From the kit's `Engine/` folder:

```
python3 play_map.py --list                                  # the maps
python3 play_map.py m06 mybot starter_bots/cpp              # play map m06
```

The same map with the same bots always gives the same game.

## Tips

- Run `cq bench` before every submission: one lucky seed tells you little.
- `cq check` is the quickest way to catch a bot that crashes or times out.
- Read `cq logs` when a game goes wrong; print to **stderr** in your bot, never to stdout (stdout is the protocol).

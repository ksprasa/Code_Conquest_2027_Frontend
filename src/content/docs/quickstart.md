# Quickstart

From zero to a running game in five minutes.

## 1. Get the engine

The engine is a single C++17 program. [Download the starter kit](/downloads/code-conquest-starter-kit.zip), unzip it, and build the engine from its `Engine/` folder:

```
cd Engine
make
```

## 2. Pick a starter bot

`Engine/starter_bots/` has two bots to copy:

- `python/` uses every mechanic: rover classes, transfers, scans and coin pickups.
- `cpp/` is a minimal all-Standard bot that mines, fights and grabs coins.

Build the C++ one first with `make -C starter_bots/cpp`.

A bot is a folder with a `bot.cmd` file: one line, the command that starts your program.

```
python3 bot.py
```

## 3. Play a game

```
./conquest mybot starter_bots/cpp
./conquest -s 42 mybot starter_bots/cpp          # a different map
```

The engine prints the result and writes `replay.json`. Your bot's stderr goes to `logs/`.

> **Note:** The same seed with the same bots always produces the same game.

## 4. Watch the replay

The replay viewer on the site is coming soon. Until then, use the command-line tool or the VS Code extension below: both open replays in a built-in viewer. During the first days of prelims we also email you the replays of your ranked matches.

## 5. Optional: the `cq` tool and VS Code extension

The starter kit has a `tools/` folder with two helpers. They run on Linux and macOS; on Windows use WSL. You need Python 3 and a C++ compiler (g++).

```
pip install tools/code_conquest_cli-0.1.0-py3-none-any.whl
cq setup Engine                   # once
cq new mybot                      # or: cq new mybot --lang cpp
cq run mybot --open               # play the starter bot and open the replay
cq run mybot -s 7 --size 40x24    # pick a seed and map size
cq bench mybot                    # win rate over many seeds
cq check mybot                    # sanity-check before you submit
```

For VS Code: `code --install-extension tools/code-conquest-0.1.0.vsix`. It adds commands for running, benchmarking and checking your bot, and shows replays inside the editor.

## 6. Submit

Zip your bot folder (it must contain `bot.cmd`, at the top or inside one folder) and upload the `.zip` on the [Submit](/submit) page once you're happy with it. Limits: 1 MB zip, 2 MB unzipped, 50 files, 6 uploads per hour. We keep your newest 20 and run your **active** submission in ranked matches.

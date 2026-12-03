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

Open the [Viewer](/viewer) and drop `replay.json` onto it. You can scrub turns, follow any team's fog of war and hover tiles to inspect them.

## 5. Go further

- Speed up your loop with the [`cq` command-line tool](/rules/cli) or the [VS Code extension](/rules/vscode).
- When you're happy with your bot, follow [Submitting your bot](/rules/submitting).

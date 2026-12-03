# VS Code extension

Run matches, check and benchmark your bot, and watch replays without leaving the editor.

## Install

The extension is `tools/code-conquest-0.1.0.vsix` in the [starter kit](/downloads/code-conquest-starter-kit.zip).

```
code --install-extension tools/code-conquest-0.1.0.vsix
```

Or in VS Code: **Extensions → ⋯ → Install from VSIX…**. It carries its own copy of [`cq`](/rules/cli), so you only need **python3** (3.8+) and **g++** on your PATH. Works on Linux, macOS and WSL (on Windows, open your folder with the WSL extension).

## Set up

1. Open your bot's folder (or the starter kit) in VS Code.
2. Run **Code Conquest: Set Engine Folder…** and pick the `Engine` folder. You can skip this if the engine is inside your workspace, or if you already ran `cq setup`.
3. Run **Code Conquest: Doctor** to check everything.

## What you get

- **Code Conquest sidebar** in the activity bar:
  - **Bots** lists every folder with a `bot.cmd`, with ▶ Run, ✓ Check and 📈 Benchmark buttons.
  - **Matches** lists recent matches with their score, and a warning icon if a bot timed out or was eliminated. Click one to watch it.
- **Run a match** with ▶ in the editor title while a bot file is open, the status-bar button, or **Code Conquest: Run Match…** (pick your bot, the opponent and a seed). **Run Last Match Again** repeats it. The replay opens automatically and a notification offers **Replay** and **Logs**.
- **Replay viewer** in a tab: the same viewer as the [website](/viewer). It opens `.cq/matches/**/replay.json` files directly; for any other replay use **Open With… → Code Conquest Replay**. It follows your light or dark theme and reloads when the file changes.
- **Check Bot** and **Benchmark Bot** run `cq check` and `cq bench` in a terminal.
- **New Bot from Starter…** copies the Python or C++ starter bot.

## Settings

| Setting | Default | |
|---|---|---|
| `codeConquest.enginePath` | empty | engine folder; empty means the one from `cq setup` or found in the workspace |
| `codeConquest.defaultOpponent` | `python` | `python`, `cpp`, or a bot folder in the workspace |
| `codeConquest.seed` | `1` | default seed |
| `codeConquest.benchSeeds` | `10` | seeds per opponent for Benchmark |
| `codeConquest.openReplayAfterRun` | `true` | open the replay when a match ends |
| `codeConquest.extraArgs` | `[]` | extra `cq run` arguments, e.g. `["--turns","150"]` |
| `codeConquest.python` | `python3` | interpreter for the bundled CLI |
| `codeConquest.cliPath` | empty | use an installed `cq` instead of the bundled one |

Matches are saved in `.cq/` in your workspace. Add it to `.gitignore`.

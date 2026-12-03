# Submitting your bot

How to upload your bot, and what we do with it.

## Before you submit

1. Run `cq check mybot` (see the [cq tool](/rules/cli)) or play a few games with `./conquest`. Make sure the bot doesn't crash or time out.
2. Make sure your bot **builds and runs from `bot.cmd` alone**. We run it the same way you do: the command in `bot.cmd`, inside your bot's folder. C++ bots need their `Makefile` and sources; we build them with `make`.
3. Read [Limits](/rules/limits) for the time and memory your bot gets. Memory is measured before zipping.

## Make the zip

Zip your **bot folder**. `bot.cmd` must be at the top of the zip, or inside a single folder at the top.

```
cd mybot
zip -r ../mybot.zip .
```

or zip the folder itself: `zip -r mybot.zip mybot/`.

| Rule | Limit |
|---|---|
| File type | one `.zip` per upload |
| Zip size | 1 MB |
| Unzipped size | 2 MB |
| Files | 50 |
| Required | `bot.cmd` (top level or inside one folder) |
| Not allowed | encrypted zips, symlinks, paths with `..` |

Don't include build outputs, `.cq/` match folders, replays or `node_modules`. Keep it small.

## Upload

1. [Log in](/login) and open the [Submit](/submit) page.
2. Drop your `.zip`, choose **Python** or **C++**, add an optional note for your team, and press **Upload submission**.
3. Your first upload becomes **active** automatically. After that, uploads are saved but don't replace your active bot until you press **Make active** on the one you want.

## Limits and history

- **6 uploads per team per hour.**
- We keep your **newest 20** uploads; older ones are deleted. Your active submission is never deleted.
- Anyone on the team can upload and choose the active bot.
- Uploads open when prelims start. Until then the page shows that submissions are locked.

## What happens next

We run each team's **active** submission against the others in ranked 1v1 matches and update the [leaderboard](/leaderboard) by hand after each round, so it doesn't change the moment you upload. During the first days of prelims we also email you the replays of your matches. See [Format](/rules/format) for how pairing and scoring work.

> **Tip:** Submit early and often. You can always switch back to an older submission with **Make active**.

# Overview

Write one program that commands a fleet of rovers: mine ore, haul it home, fight over the rich ground and raid enemy vaults. The team with the most ore in its bank when the dust settles wins.

{{match:A real 1v1 game on a 24×24 map: Forge (blue) runs miners and carriers, Raiders (orange) hunt them. Replayed on a loop.}}

## The game in one minute

- Each team starts with **2 rovers** and **100 ore** next to its **vault**.
- Every turn your program reads what its rovers can see and answers with one command per rover: move, mine, attack, hand over cargo or scan for mines.
- Ore you carry home goes into your **bank**. The bank is both your **score** and your **money**: you spend it on new rovers and upgrades.
- Games last up to **300 turns**. Prelim games are **1v1**.

## What's in the game

- **Four [rover classes](/rules/rovers):** Standard, Miner, Carrier and Scout, each with different stats.
- **[Transfers](/rules/transfers):** rovers can hand cargo to each other.
- **Special tiles:** [oil](/rules/oil) costs an extra turn, [portals](/rules/portals) link two tiles, and [mines](/rules/mines) are hidden until sensed or scanned.
- **[Combat](/rules/combat):** destroying a rover pays a bounty and drops its cargo as coins. [Vaults](/rules/vaults-and-raids) have turrets and can be raided.

## Next steps

- New here? Follow the [Quickstart](/rules/quickstart) to run your first game locally.
- Read the rules page by page, starting with [The map](/rules/the-map).
- Writing a bot? The [Bot API](/rules/bot-api) describes exactly what your program reads and writes.

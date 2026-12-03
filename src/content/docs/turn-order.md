# Turn order

All teams submit their commands, then the turn resolves in this exact order.

1. **Upgrades** are bought.
2. **Attacks** land, from start-of-turn positions. Destroyed rovers drop their cargo as coins; bounties are paid.
3. **Movement**: collisions and swaps cancel; then **portals** teleport; then rovers that entered **oil** become stuck.
4. **Mines** detonate under rovers that just moved onto them.
5. **Coins** are picked up by rovers standing on them.
6. **Mining** and **scans**.
7. **Transfers**, in increasing giver id.
8. **Vault turrets** fire.
9. **Deposits**, then **raids**.
10. **Spawns**.
11. Teams with no rovers that can't afford one are **eliminated**.

> **Note:** Attacks resolve before movement, so moving away doesn't avoid an attack made that turn.

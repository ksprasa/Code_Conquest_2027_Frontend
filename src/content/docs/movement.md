# Movement

`M <id> N|E|S|W` moves a rover one tile. Everyone moves at the same time.

{{demo:movement}}

## Rules

- Moves into rock or off the map are refused.
- Moving onto a tile where another rover stays put is refused.
- If two rovers try to enter the same tile, **neither moves**.
- If two rovers try to swap places, **neither moves**.
- Moving into a tile another rover is leaving is fine.
- A rover that entered [oil](/rules/oil) last turn can't move this turn.
- Stepping onto a [portal](/rules/portals) moves you to its partner.

> **Note:** These collision rules apply to your own rovers too.

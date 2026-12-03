# Oil

Oil slicks slow down anything that drives into them.

{{demo:oil}}

## Rules

- A rover that **moves onto** oil is **stuck** on its next turn: move commands are refused.
- Stuck rovers can still mine, attack, transfer or scan.
- Standing still on oil doesn't re-stick you; only entering it does.
- Bots see oil as `~` and a `stuck` flag on each rover.

# Transfers

`T <id> <target> [amount]` hands cargo to one of your own rovers within 1 tile.

{{demo:transfer}}

## Rules

- The target must be your own rover, within **1 tile** (Manhattan distance).
- Without an amount, the rover gives as much as the target can hold.
- Transfers happen **after movement and mining**, so a carrier can drive up and receive cargo in the same turn.
- Transfers resolve in increasing rover id, so ore can be passed along a chain in one turn.
- Giving is the rover's action for the turn; receiving is free.

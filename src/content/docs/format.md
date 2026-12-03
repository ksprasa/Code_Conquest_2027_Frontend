# Format and scoring

How games are won, and how the competition is structured.

## Winning a game

- A game lasts up to **300 turns**, or until one team is eliminated.
- If one team is eliminated, the other wins. Otherwise the higher **bank** wins.
- Ties go to total ore deposited over the game, then rovers alive.

## Elimination

A team is eliminated when:

- it's **wiped out**: no rovers left and not enough ore for the cheapest rover;
- its bot crashes or stops reading input;
- it times out more than 3 times (see [Limits](/rules/limits)).

Once a team is eliminated the game ends and the other team wins.

## The competition

- Prelim games are **1v1**. Pairing is Elo based. The finals are a free-for-all among the top teams.
- A match is a series of games on different maps. The team that wins the most games wins the match.
- Games are played on a fixed set of **20 tournament maps**, square and rectangular (from 24×40 up to 48×32). They are listed in the starter kit (`Engine/maps/maps.json`) so you can practise on every one. Every map is symmetric, so both sides get the same layout.
- Prelims run **Dec 4–10**. The **finals are on Jan 4**; details will be announced later.

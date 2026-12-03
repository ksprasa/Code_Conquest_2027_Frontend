# Limits and timeouts

What your bot is allowed to use.

| Limit | Value |
|---|---|
| Time to answer `INIT` | 3 seconds |
| Time per turn | 250 ms |
| Timeouts allowed | 3 (the 4th eliminates your bot) |
| Memory | 512 MB |
| CPU time for the whole game | 83 seconds (init + 250 ms per turn + 5 s) |
| Network | none |
| Extra processes or threads | none |

- A late answer counts as a timeout and your rovers do nothing that turn. Answers for old turns are ignored.
- Bots run in a sandbox. Trying to break, slow down or escape it gets you disqualified.
- Any language works as long as it runs from `bot.cmd` in the runtime image. Python 3 and C++17 starters are provided.

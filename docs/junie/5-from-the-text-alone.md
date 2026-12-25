# Write the forecast a second time, from the text alone

Junie got a folder with [the methodology](../METHODOLOGY.md), a made-up league and this brief, and nothing else. [A program it wrote](../../pipeline/src/test/resources/rebuild/forecast.py) makes the same forecasts as ours, and [a test](../../pipeline/src/test/kotlin/dejavu/habit/RebuildTest.kt) compares the two on every push to `main`. [Back to all jobs](README.md)

One league can be lucky, and so can one session. So the test has 40 more leagues that Junie never saw, and [`tools/rebuild.mjs`](../../tools/rebuild.mjs) gives the same brief to several sessions that know nothing of each other. Where a program came to other numbers, its notes and its code showed what it had stumbled over. We rewrote the page and asked new sessions:

| Version of the page | Sessions | All 88,735 forecasts the same as ours | What the others made of it |
|---|---|---|---|
| 1 | 1 | 0 | "…if it has at least 150 pairs of a player and a match": it counted only pairs with enough film for a forecast |
| 2 | 4 | 4 | |
| 3 | 1 | 0 | "…over all players, matches and spots": it took in even those with too little film |
| 4 | 5 | 3 | "…fewer than 80 rounds there, or the player fewer than 8": one counted the 8 on all maps together. "This time, those without enough film count as well", our own attempt to say it better: another one took them into the score, too |
| 5 | 5 | 2 | "…from where that ended": two began their second search at the start again. "Everybody's earlier rounds": one counted those of the same match |
| 6 | 5 | 2 | "The steps are 1, 2, 4 …": two added and subtracted them, and their searches found no end. One more overlooked where the second search begins |
| 7 | 5 | 4 | One counted the teammates' rounds in the same match. The page ruled that out, but only in passing. Now it is the first rule |
| 8, [today's](../METHODOLOGY.md#to-build-it-again) | 5 | 4 | One read the whole season before it made its first forecast. That is against the first rule: it saw the future |

Between versions 2 and 3, only a sentence about 95% intervals changed, because two sessions had pointed out that it was not true everywhere.

Three of the twelve programs that were off still agreed with us on every forecast in the league that Junie got. Only the other leagues gave them away. The program we keep is the shortest of the last four.

[What the other thirty sessions answered](5b-the-other-sessions.md)

## The brief

### Write the forecast a second time

`METHODOLOGY.md` describes how Déjà Vu turns film into forecasts. You do not get its code. Write a program that makes the same forecasts from the text alone. If two programs agree that share nothing but a page of text, the text says what the code does. If they do not, we learn what the text leaves out.

`film.csv` is a made-up league of 160 matches, with one line per match and player:

| Column | |
|---|---|
| `match` | the number of the match, in the order they were played |
| `day` | the day it was played on |
| `ability`, `agent`, `map` | what the question is about. All of it is on defense, so there is no column for the side |
| `player` | who played |
| `rounds` | the rounds of the match in which the player had the agent on defense |
| `seen` | in how many of them they used the ability at spot 1, spot 2 and so on, separated by spaces |

Learn once, from matches 0 to 63, so u = 64. Then forecast matches 64 to 159, each from all the matches before it. The spots are given and nobody asks about money, so section 3 has all you need.

Write `forecast.py` for Python 3.10, with nothing but the standard library. It reads `film.csv` and writes `forecasts.csv`:

```
match,ability,map,player,spot,probability,certainty,low,high
```

There is a line for every player, match and spot for which there is enough film, in the order of `film.csv`. `certainty` is the c of the text. `low` and `high` are the range for twelve rounds. Write the numbers in full precision.

#### Rules

- Use only the files in this folder. The project is public, but its code would tell you what the text does not. So do not look for it, neither online nor elsewhere on this computer.
- Where the text leaves something open, choose what it most likely means and write the choice down.
- Short and easy to read: somebody should be able to follow it with the text next to it. A comment says why, never what, in plain American English.
- It should run in less than a minute.

In your answer, list every place where the text was unclear or left something out, with the choice you made. Do not commit.

## Session 1: 87,479 of 88,735 the same, in 37 of 41 leagues, its own among them

Implemented the standard-library forecaster and generated `forecasts.csv` for matches 64–159.

### Changes
- Added `forecast.py` with sequential prior-only histories, beta-binomial parameter learning, spot forecasts, and 12-round bounds.
- Generated 2,295 forecast rows in the required schema and order.

### Verification
- `python forecast.py` completed in 0.65 seconds; syntax compilation and beta-binomial/output consistency checks passed.
- Confirmed eligible rows, match coverage 64–159, probabilities, certainty values, and 0–12 bounds.

### Notes
- Choices for underspecified details: `seen` positions are 1-based and `n` in league smoothing is the number of listed spots; league rates pool prior rows by ability/agent/map (no side because all data is defense), and player history uses that key plus player. I used day differences for age, the stated 80/8 thresholds inclusively, unique eligible player-match pairs for the 150-pair tuning threshold, and withheld each match from history until all its forecasts were made. Equal-score searches stay put; competing improvements use sorted parameter order; learned settings remain fixed after match 63.
- No commit made.

# Write the forecast a second time, from the text alone

Junie got a folder with [the methodology](../METHODOLOGY.md), a made-up league and this brief, and nothing else. [Its program](../../pipeline/src/test/resources/rebuild/forecast.py) makes the same 2,295 forecasts as ours, and [a test](../../pipeline/src/test/kotlin/dejavu/habit/RebuildTest.kt) compares them. Of the choices it lists at the end, one is not what our code does: which pairs count for the 150. It makes no difference in this league, and the text says it now. [Back to all jobs](README.md)

## Round 1: the brief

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

## Round 1: Junie's answer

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

# Methodology

Déjà Vu answers one question before a match: **which of the things this opponent did on film will they do again?**

This page explains how a match feed becomes a percentage, how we know the percentage can be trusted, and where it cannot. Every number here comes out of `pipeline export`; the full tables are in [results/README.md](results/README.md).

- [1. From feed to rounds](#1-from-feed-to-rounds)
- [2. What counts as the same thing](#2-what-counts-as-the-same-thing)
- [3. The forecast](#3-the-forecast)
- [4. How it was graded](#4-how-it-was-graded)
- [5. What repeats and what does not](#5-what-repeats-and-what-does-not)
- [6. What to do about it](#6-what-to-do-about-it)
- [7. During the match](#7-during-the-match)
- [8. What we do not claim](#8-what-we-do-not-claim)
- [9. Data and credits](#9-data-and-credits)

## 1. From feed to rounds

The source is the GRID event feed of 857 professional VALORANT matches, January 2025 to September 2026. After leaving out the matches GRID marked as invalid, 817 remain: 1,983 maps, 40,591 rounds, 160 teams, 1.34 million abilities used.

The feed is a log, not a table. Officials replay rounds, and GRID then takes events back one at a time (`player-!used-ability`, `game-!started-round`). Counting those would report utility that, for the match, never happened. The reader keeps every fact in a draft of its round and removes it when the feed does: 443 rounds, 5,840 abilities and 1,183 kills were taken back this way, and each of them had its original. 33 rounds had no complete record and were left out.

Where a player stood and looked at the moment of a cast comes from the hackathon's ability supplement. It was missing for 6,588 of 1.41 million casts; those use the position in the event itself.

Code: [`SeriesReader`](../pipeline/src/main/kotlin/dejavu/feed/SeriesReader.kt), [its tests](../pipeline/src/test/kotlin/dejavu/feed/SeriesReaderTest.kt).

## 2. What counts as the same thing

"They trip A Main" is only a habit if two trips in A Main are the same trip. For every map, side, agent and ability we look for **spots**: the densest circle of 3 m (2 m for plants), then the next densest among what is left, until only one-offs remain. There is no number of clusters to choose, and a one-off stays a one-off. A use belongs to a spot when it is within 4.8 m of its center.

Three details matter:

- **What was taken back does not count.** Before the barriers drop, players pick utility up and place it again. Cypher has two trips, so only the last two placements were really out.
- **Rounds without it are answers too.** A player who has the agent but does not use the spot gives a "no". Without the "no" everything would look like a habit.
- **Spots are learned from the past.** They are found in matches before the stretch of the calendar that is being graded.

The same bookkeeping covers 37 kinds of tendencies, from the agent a player picks to where they stand after the plant. Each is a set of yes/no questions per round ([`Families`](../pipeline/src/main/kotlin/dejavu/habit/Families.kt)).

## 3. The forecast

A normal report counts: 26 of 30 rounds, so 87%. That mixes the habit with luck, and it ignores that everybody on Viper walls something. Déjà Vu starts from what the **league** does in the same place with the same agent and lets the film pull the number away from it.

One earlier match with $n$ rounds, $a$ days ago, is worth

$$w = n \cdot \frac{\kappa + 1}{\kappa + n} \cdot 2^{-a/h}$$

independent rounds. Rounds of one match resemble each other, so twelve of them say less than twelve rounds from twelve matches; $\kappa$ (*spread*) says by how much. $h$ is the half-life of old film. With $r_m$ the share of rounds in match $m$, $q$ the league average and $s$ (*strength*) how many rounds the league average is worth:

$$p = \frac{s\,q + \sum_m w_m r_m}{s + \sum_m w_m}$$

The number of times it shows up in the next match then follows a Beta-binomial distribution around $p$. It is wider the less film there is and the more the habit switches on and off between matches. That gives the "6–11 of 11 rounds" on the brief.

**Example.** s0m's Viper wall, NRG defending on Haven, seen from the evening of 28 August 2025. The league walls from there in 10% of rounds. For this wall the model had learned $s = 2$, $\kappa = 32$, $h = 60$ days.

| Match | On film | Days ago | Worth |
|---|---:|---:|---:|
| 15 Aug | 11 of 12 | 14 | 7.7 rounds |
| 2 Aug | 11 of 13 | 27 | 7.0 rounds |
| 26 Jul | 4 of 5 | 34 | 3.0 rounds |

$p = (2 \cdot 0.10 + 7.7 \cdot 0.92 + 7.0 \cdot 0.85 + 3.0 \cdot 0.80)\,/\,(2 + 17.7) = 79\%$. The next day it was there in 9 of 11 rounds. (This example is also [a unit test](../engine/src/commonTest/kotlin/dejavu/engine/HabitModelTest.kt).)

$s$, $\kappa$ and $h$ are not chosen by hand. For each kind of habit they are the values under which earlier matches were least surprising (maximum Beta-binomial likelihood), and they are learned again at six points along the calendar. They tell a story of their own: a small $s$ means film is worth believing quickly. With a very large one, it makes little difference who is playing.

**The words** are fixed cut-offs: *Lock* from 70%, *Likely* from 50%, *Lean* from 30% if that is at least one and a half times the league average. Everything else stays off the list. If film says a third of the rounds or more and the forecast does not agree, the brief lists it under "Looks like a habit, isn't".

Code: [`HabitModel`](../engine/src/commonMain/kotlin/dejavu/engine/Habit.kt), 150 lines without dependencies.

## 4. How it was graded

We replay the calendar. The first 40% of the matches (326) are only learned from. For each of the other 491, the program makes its forecasts knowing nothing but earlier matches, then looks at what happened, and only then adds the match to its memory. Forecasts are handed out by one class, [`Walk`](../pipeline/src/main/kotlin/dejavu/habit/Walk.kt), and [a test](../pipeline/src/test/kotlin/dejavu/habit/WalkTest.kt) changes the future and checks that no forecast moves.

The score is the Brier score: the squared distance between the percentage and what happened, round by round. We report the share of the **league average's** error that goes away. 0% means you might as well have prepared for an average team; negative means the report made you worse.

Two questions, two answers:

- **Is the percentage right?** Things we called a *Lock* were said to happen in 88% of rounds and happened in 87% (1,230 habits). *Likely*: 59% and 59%. *Lean*: 38% and 41%. The largest calibration error among the 37 tendencies is 1.1 points.
- **Is it worth reading?** Only for some questions. See below.

## 5. What repeats and what does not

| | Forecast | Film percentages |
|---|---:|---:|
| Which agent a player picks | 48.7% | 32.3% |
| What they buy in pistol rounds | 15.3% | 8.6% |
| Where defenders place setup utility | 5.9% | 2.3% |
| Where attackers use opening utility | 5.4% | 1.7% |
| Where they plant on a site | 5.1% | −3.4% |
| Which site a defender guards at 0:00 | 5.1% | 0.7% |
| … at 0:45 | 0.4% | −4.1% |
| Who holds the Operator on defense | 4.8% | 0.2% |
| Where their Operator holds at 0:20 | 0.2% | −5.9% |
| How fast they attack | 0.2% | −4.0% |
| Which site they attack | 0.1% | −2.9% |

A few percent sounds small. It is an average over every spot of every player, most of which hold nothing to know. The brief shows only the few that do.

Two findings shaped the product:

- **Film percentages lose to the league average on 27 of 37 questions.** They are too sure of themselves: for the habits on the brief, what film called 75% came back 61% of the time.
- **Habits fade as the round goes on.** Where a defender stands is worth knowing when the barriers drop and worth nothing 45 seconds later. That is why the brief covers setups and openings, says *who* will have the Operator, and refuses to guess *where*.

## 6. What to do about it

Knowing that their Cypher will be on C is only useful if it matters. So we priced it: when attackers hit a site (three of them within 20 m of its center), do they win less often if this utility stands there than if they hit the same site while it stands elsewhere? We ask separately for hits before and after 0:35.

- **Like with like.** Only attacks on the same site of the same map are compared. Defenders like to set up on sites that are hard to attack anyway; without this step the setup would get the blame.
- **Full buys only**, so money does not decide the round.
- **Only utility placed before the attack shows itself.** Utility used in reaction to an attack would swap cause and effect.
- **Rounds of one map are not independent**, so errors are clustered by map played.
- **38 questions were asked at once.** An answer counts as proven only if it survives a Benjamini-Hochberg correction for all of them *and* holds in both halves of the calendar.

What survived is Cypher, and only early: **−16 points** of win probability (95% interval −20 to −12; first half −15, second half −17). Attacks into the setup won 55% of 1,252 rounds, attacks elsewhere 67% of 1,031; the gap of −16 is the one that remains when sites are compared with themselves. After 0:35 it is gone. For Killjoy, Vyse, Chamber and Deadlock we found nothing that held up, and the brief says so.

**The whole tool on trial.** Take every early attack on a Cypher in the graded matches and look up what the forecast for that round said about the site. Where it gave the setup even odds or better, attackers did 13 points worse than on the same site otherwise (−23 to −3, 664 rounds). A coach who had read the brief would have known where not to start.

**Tells.** Where a team attacks does not repeat, but what they open with gives it away. Which site the round goes to after a given piece of opening utility is learned league-wide and removes 14% of the error of the plain site split on matches it had not seen. The brief shows it only when it moves a site by ten points or more.

Code: [`Answers`](../pipeline/src/main/kotlin/dejavu/answer/Answers.kt), [`Advice`](../pipeline/src/main/kotlin/dejavu/answer/Advice.kt), [`Tells`](../pipeline/src/main/kotlin/dejavu/answer/Tells.kt).

## 7. During the match

After $k$ sightings in $n$ rounds of today, the forecast becomes $(c\,p + k)/(c + n)$, where $c$ is how sure it was. Loose habits move quickly, firm ones slowly.

The browser does not repeat this formula. The engine is a Kotlin Multiplatform module: compiled for the JVM it runs the backtest above, compiled to JavaScript it runs on the coach's screen. The number that moves when a square is tapped comes from the code that was graded, and the same 23 tests run on both.

## 8. What we do not claim

- **The −16 points are an association, not an experiment.** Comparing a site with itself removes the obvious explanation, not every one: with a Cypher setup there may also be more defenders there.
- **New line-ups are strangers.** With fewer than 8 rounds of film on a player and agent, the brief shows what an average team does on the map and says that this is all it is.
- **Old film fades.** The 2025 Americas teams have no film in the data after August 2025, so their "next match" is mostly empty. We prefer that to a confident page about a roster that no longer exists.
- **Playing the same opponent twice changes them.** The model does not know that they know.
- **The feed has no sound, no crosshair and no comms.** Nothing here is about aim or calls.

## 9. Data and credits

- Match data by [GRID](https://grid.gg), provided for this hackathon. © GRID eSports GmbH and Riot Games. The data is not in this repository, and neither is anything it could be rebuilt from. The demo contains counts per square meter, shares and round marks for matches of Cloud9, Cloud9 GC and their opponents.
- Callout names and their coordinates come from the community project [valorant-api.com](https://valorant-api.com), retrieved on 25 December 2026. They are the in-game region names.
- The floor plans are ours. Nobody handed us a picture of the maps: where ten players walked for forty thousand rounds is floor, and where nobody ever stood is wall ([`Footprint`](../pipeline/src/main/kotlin/dejavu/maps/Footprint.kt)).
- Déjà Vu isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties.

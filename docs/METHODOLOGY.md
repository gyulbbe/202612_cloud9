# Methodology

Déjà Vu answers one question before a match: **which of the things this opponent did on film will they do again?** Then it lets a team meet them the evening before: five friends play rounds of that opponent, each with a voice in one ear.

This page explains how a match feed becomes a percentage, how we know the percentage can be trusted, and where it cannot. [Section 9](#9-the-rehearsal) explains how a round on film becomes orders that a person can follow, and what that is worth. The numbers here come out of the pipeline (`extract`, `study` and `export`); the main tables are in [results/README.md](results/README.md). The intervals around results are 95% intervals. Only the range next to a habit on a brief is narrower: it is meant to hold four times out of five.

- [1. From feed to rounds](#1-from-feed-to-rounds)
- [2. What counts as the same thing](#2-what-counts-as-the-same-thing)
- [3. The forecast](#3-the-forecast)
- [4. What goes on the brief](#4-what-goes-on-the-brief)
- [5. How it was graded](#5-how-it-was-graded)
- [6. What repeats and what does not](#6-what-repeats-and-what-does-not)
- [7. What to do about it](#7-what-to-do-about-it)
- [8. Money, and the match itself](#8-money-and-the-match-itself)
- [9. The rehearsal](#9-the-rehearsal)
- [10. What we chose by hand](#10-what-we-chose-by-hand)
- [11. What we do not claim](#11-what-we-do-not-claim)
- [12. Data and credits](#12-data-and-credits)

## 1. From feed to rounds

The source is the GRID event feed of 857 professional VALORANT matches, January 2025 to September 2026. After leaving out the matches GRID marked as invalid, 817 remain: 1,983 maps, 40,591 rounds, 160 teams, 1.33 million abilities used.

The feed is a log, not a table. Officials replay rounds, and GRID then takes events back one at a time (`player-!used-ability`, `game-!started-round`). Counting those would report utility that, for the match, never happened. The reader keeps every fact in a draft of its round and removes it when the feed does: 443 rounds, 5,840 abilities and 1,183 kills were taken back this way, and each of them had its original. 33 rounds had no complete record and were left out.

It also runs on after the end. A round is decided when the last player falls, the spike goes off or is defused, or the clock runs out, but the feed closes it seven seconds later. What players throw and where they run in between answers nothing about the next match. So a round ends for us when it is won, and 9,904 abilities used after that are left out.

Where a player stood and looked at the moment of a cast comes from the hackathon's ability supplement. It was missing for 6,588 of 1.41 million casts; those use the position in the event itself.

Code: [`SeriesReader`](../pipeline/src/main/kotlin/dejavu/feed/SeriesReader.kt), [its tests](../pipeline/src/test/kotlin/dejavu/feed/SeriesReaderTest.kt).

## 2. What counts as the same thing

"They trip A Main" is only a habit if two trips in A Main are the same trip. For every map, side, agent and ability we look for **spots**: the densest circle of 3 m (2 m for plants), then the next densest among what is left, until only one-offs remain. There is no number of clusters to choose, and a one-off stays a one-off. The search stops when the next circle would hold fewer than 12 uses, less than 0.4% of them all (3% for plants), or after 60 spots. A use belongs to a spot when it is within 4.8 m of its center, and a plant within 3.2 m. (With circles of 2 m or 4 m the forecasts come out nearly the same, see [section 10](#10-what-we-chose-by-hand).)

Three details matter:

- **What was taken back does not count.** Before the barriers drop, players pick utility up and place it again. Cypher has two trips, so only the last two placements were really out.
- **Setup begins with the buy phase, however long that is.** It takes 30 seconds, unless a timeout, a pause or the start of a match stretches it to minutes. What somebody places right before a timeout still stands when the barriers drop. We used to look back two minutes and missed it. Pistol rounds, which follow the longest breaks, suffered most.
- **Rounds without it are answers too.** A player who has the agent but does not use the spot gives a "no". Without the "no" everything would look like a habit.
- **Spots are learned from the past.** They are found in matches before the stretch of the calendar that is being graded.

The same bookkeeping covers 37 kinds of tendencies, from the agent a player picks to where they stand after the plant. Each is a set of yes/no questions per round ([`Families`](../pipeline/src/main/kotlin/dejavu/habit/Families.kt)).

## 3. The forecast

A normal report counts: 26 of 30 rounds, so 87%. That mixes the habit with luck, and it ignores that everybody on Viper walls something. Déjà Vu starts from what the **league** does in the same place with the same agent and lets the film pull the number away from it.

One earlier match with $n$ rounds, $a$ days ago, is worth

$$w = n \cdot \frac{\kappa + 1}{\kappa + n} \cdot 2^{-a/h}$$

independent rounds. Rounds of one match resemble each other, so twelve of them say less than twelve rounds from twelve matches; $\kappa$ (*spread*) says by how much. $h$ is the half-life of old film. With $r_m$ the share of rounds in match $m$, $q$ the league average and $s$ (*strength*) how many rounds the league average is worth:

$$p = \frac{s\,q + \sum_m w_m r_m}{s + \sum_m w_m}$$

The number of times it shows up in the next match then follows a Beta-binomial distribution around $p$. It is wider the less film there is and the more the habit switches on and off between matches. That gives the "6–12 of 12 rounds" on the brief: before a match nobody knows how many rounds a side will have, so it counts with the twelve of a half.

**Example.** s0m's Viper wall, NRG defending on Haven, before the match on August 29, 2025. The league walls from there in 10% of rounds. For this wall the model had learned $s = 1$, $\kappa = 8$, $h = 30$ days.

| Match | On film | Days before | Worth |
|---|---:|---:|---:|
| Aug 15 | 11 of 12 | 14 | 3.9 rounds |
| Aug 2 | 11 of 13 | 27 | 3.0 rounds |
| Jul 26 | 4 of 5 | 34 | 1.6 rounds |

$p = (1 \cdot 0.10 + 3.9 \cdot 0.92 + 3.0 \cdot 0.85 + 1.6 \cdot 0.80)\,/\,(1 + 8.5) = 79\%$. The next day it was there in 10 of 11 rounds. (This example is also [a unit test](../engine/src/commonTest/kotlin/dejavu/engine/HabitModelTest.kt).)

$s$, $\kappa$ and $h$ are not chosen by hand. For each kind of habit they are the values under which earlier matches were least surprising (maximum Beta-binomial likelihood), and they are learned again at six points along the calendar. They tell a story of their own: a small $s$ means film is worth believing quickly. With a very large one, it makes little difference who is playing.

### To build it again

What is still missing to compute the same numbers:

- **Only earlier matches count.** A match is never part of its own forecasts. That goes for everybody who plays in it: what a teammate did in the same match is not in the league average yet.
- **The league average.** $q$ counts everybody's rounds with the same map, side and agent, and half a round of doubt, so that nothing is impossible. For one of $n$ spots: $q = (\text{seen} + \frac{0.5}{n+1})\,/\,(\text{rounds} + 0.5)$. There is no forecast until the league has 80 earlier rounds with this map, side and agent, and the player 8 of them.
- **How sure we are.** The chance in the next match follows a Beta distribution with mean $p$ and concentration $c = 1/v - 1$. Two things make it wide: matches differ, and we may have misjudged the player.

$$v = \frac{1}{\kappa+1} + \frac{\kappa}{\kappa+1} \cdot \frac{1}{s + \sum_m w_m + 1}$$

- **The range.** The number of rounds with the habit, $X$ out of $n$, is Beta-binomial with $\alpha = c\,p$ and $\beta = c\,(1-p)$. The range goes from the smallest $k$ with $P(X \le k) > 10\%$ to the largest with $P(X \ge k) > 10\%$.
- **Learning.** The program tries only these values: 1, 2, 4 … 256 for $s$; ½, 1, 2 … 128 for $\kappa$; and 7, 14, 30, 60, 120, 240, 480 and 960 days for $h$. It learns which of them fit from the $u$ matches before the first forecast:
  1. The first $\lfloor u/4 \rfloor$ of these matches are only film. The others are forecast, each from the matches before it.
  2. Three values, one for each of $s$, $\kappa$ and $h$, have a score: the sum of the logarithms of the Beta-binomial probabilities of what was seen, over all these forecasts. Whatever has too little film for a forecast is not part of any score.
  3. A search moves one of the three at a time, to the next higher or the next lower value in its list. It tries all of these moves and makes the one with the best score, if that is better than staying. Then it does the same again. It ends when no move is better.
  4. The first search is for all abilities together. It begins with 16, 32 and 60.
  5. Then every common ability gets a search of its own. It begins where the first search ended. The rare abilities keep the values of the first search. An ability is common if there are at least 150 pairs of a player and a match with it among the matches that are forecast. For this count, and only for it, too little film does not matter.

**Is that enough?** We gave this page to [Junie](junie/5-from-the-text-alone.md), JetBrains' coding agent, with a made-up league and without our code, in 31 sessions that knew nothing of each other. Where a program came to other numbers, we looked for the sentence it had stumbled over and wrote it again. With the page as it is now, four programs out of five make the same 88,735 forecasts as ours in 41 leagues, to 12 digits, with the same ranges. (The fifth broke the first rule above.) [One of them](../pipeline/src/test/resources/rebuild/forecast.py) stays, and [a test](../pipeline/src/test/kotlin/dejavu/habit/RebuildTest.kt) compares it with the engine on every push to `main`. When this page changes, [`tools/rebuild.mjs`](../tools/rebuild.mjs) asks again.

Code: [`HabitModel`](../engine/src/commonMain/kotlin/dejavu/engine/Habit.kt), without dependencies.

## 4. What goes on the brief

Most forecasts say nothing a coach does not know. These rules decide what is printed, and none of them looks at the match being forecast.

- **The agent has to be likely.** Nearly every habit belongs to an agent. It is printed when the player is at least 20% likely to pick that agent on the map, and the brief shows the chance: "on Viper, which they pick 60% of the time". The percentage next to the habit is for the rounds in which they did.
- **Numbered habits are their own.** A habit is numbered when it is at least 30% likely *and* clearly above the league: one and a half times as often or, from 50% up, 15 points more. *Lock* starts at 70%, *Likely* at 50%, *Lean* is the rest. Only what stands at 50% or more counts in the headline "2 things NRG will do again". The headline goes by the number on the screen, so it changes with the kind of round and during the match. If they will rather not pick the agent, the headline does not promise anything: "1 thing to expect from FURIA defending on Bind, if adverso picks Viper".
- **Film follows the player.** A habit belongs to a player, so matches for a former team count too. The brief names that team.
- **How the rounds ended is counted, not forecast.** Next to a habit stands "With it, attacks won 4 of 10 on A, 0 of 5 on B, 4 of 7 on C". Open it, and those eight rounds are outlined in the list for the VOD. They were lost with the setup, not necessarily because of it: they show a coach where to look. Why they do not tell where to go is in [section 7](#two-hunches-that-did-not-pass).
- **It says why it disagrees with film.** Little film, or film that is older than this kind of habit keeps: the brief names the reason next to both numbers.
- **What to watch first.** A brief picks up to six rounds for the VOD out of those they lost with a numbered habit on the map. It takes them one after the other, always the round that adds most: a habit counts by how likely it is, less in old film, just as in the forecast, and half, a third and so on once it has been shown. Of two that add the same, the newer one. The list also says which site the attack got onto, and what the clock showed. The minutes next to it ("7 of 84 minutes") are time played, from the barriers dropping until the round is won. ([`watchList`](../web/src/brief/watch.ts))
- **The rest is sorted, not hidden.** What is just as likely but common goes under "every team does this here". If film says 35% or more and the forecast is at least a quarter lower, the brief lists it under "Looks like a habit, isn't".

On many maps nothing sets an opponent apart. Then the brief says that, and where there is more to say.

Code: [`Kind`](../pipeline/src/main/kotlin/dejavu/export/Kind.kt). The backtest below grades exactly these lists.

## 5. How it was graded

We replay the calendar. The first 40% of the matches (326) are only learned from. For each of the other 491, the program makes its forecasts knowing nothing but earlier matches, then looks at what happened, and only then adds the match to its memory.

Two tests guard this. Forecasts are handed out by one class, [`Walk`](../pipeline/src/main/kotlin/dejavu/habit/Walk.kt), and [`WalkTest`](../pipeline/src/test/kotlin/dejavu/habit/WalkTest.kt) changes the future and checks that no forecast moves. [`BriefsTest`](../pipeline/src/test/kotlin/dejavu/export/BriefsTest.kt) does the same from the outside: it turns a match and everything after it upside down and checks that the brief of the evening before is the same, line by line.

**What a brief does know about its match** is who plays and on which maps. Both are settled before the first round, but not always the evening before: in 178 of 925 cases a team came with somebody who had not played its last match. They decide which forecasts are printed, not what the forecasts say. A test swaps a player and checks that nobody else's numbers move.

**Does it find what is there, and nothing else?** In the real league nobody knows the truth. So we made up a league in which we do ([`Season`](../pipeline/src/test/kotlin/dejavu/Season.kt)) and put it through everything on this page. Tests hold the pipeline to it ([`RecordTest`](../pipeline/src/test/kotlin/dejavu/export/RecordTest.kt)):

| What is true there | What comes out |
|---|---|
| Every Sova opens three attacks of four with the same dart | "Lock". We said 75%, it happened 75% |
| Which site they attack is a roll of the dice | Does not repeat: the forecast is no better than the league average (−0.1%) |
| Running into a Cypher's traps costs 50 points | −50 (−55 to −45), proven |
| The same league, but the traps cost nothing | −1 (−6 to +5), not proven, and neither is anything else |

**Is the percentage right?** The numbered habits of all 491 matches:

| Our word | Film said | We said | It happened | Habits |
|---|---:|---:|---:|---:|
| Lock | 88% | 83% | **82%** | 425 |
| Likely | 67% | 58% | **59%** | 628 |
| Lean | 49% | 38% | **41%** | 1,580 |

The range next to a habit is meant to hold at least four times out of five. Taken for as many rounds as were then played, it held for 90%, 83% and 81% of them. Among all 37 kinds of tendencies, the largest calibration error is 1.2 points.

**Is it worth reading?** Only for some questions. The score is the Brier score: the squared distance between the percentage and what happened, round by round. We report the share of the **league average's** error that goes away. 0% means you might as well have prepared for an average team; negative means the report made you worse. The intervals treat whole matches as the unit, because rounds of one match resemble each other.

## 6. What repeats and what does not

| | Forecast | Film percentages |
|---|---:|---:|
| Which agent a player picks | 47.1% ± 2.0 | 32.3% ± 3.0 |
| What they buy in pistol rounds | 15.3% ± 1.5 | 8.6% ± 2.0 |
| Where defenders place setup utility | 6.0% ± 0.5 | 2.4% ± 0.7 |
| Where attackers use opening utility | 5.4% ± 0.5 | 1.7% ± 0.6 |
| Where they plant on a site | 5.1% ± 0.7 | −3.4% ± 1.8 |
| Which site a defender guards at the start | 5.1% ± 0.6 | 0.7% ± 1.0 |
| … 45 seconds in | 0.5% ± 0.2 | −4.2% ± 0.6 |
| Who holds the Operator on defense | 4.8% ± 1.2 | 0.2% ± 2.2 |
| Where their Operator holds 20 seconds in | 0.2% ± 0.2 | −5.9% ± 1.1 |
| How fast they attack | 0.2% ± 0.2 | −4.0% ± 0.7 |
| Which site they attack | 0.1% ± 0.1 | −2.9% ± 0.6 |

A few percent sounds small. It is an average over every spot of every player, most of which hold nothing to know. The brief shows only the few that do.

Two findings shaped the product:

- **On 25 of 37 questions film percentages do worse than the league average**, by more than luck explains. They are too sure of themselves: for the kinds of habits on the brief, what film called 74% came back 60% of the time. The 37 are not equally different from each other: 21 of them ask where somebody stands at one moment of the round.
- **Habits fade as the round goes on.** Where a defender stands is worth knowing when the barriers drop and worth next to nothing 45 seconds later. That is why the brief covers setups and openings, says *who* will have the Operator, and refuses to guess *where*.

## 7. What to do about it

Knowing that their Cypher will be on C is only useful if it matters. So we priced it: when attackers hit a site (three of them within 20 m of its center), do they win less often if this utility stands there than if they hit the same site while it stands elsewhere? We ask separately for hits in the first 35 seconds and for later ones.

- **Like with like.** Only attacks on the same site of the same map are compared. Defenders like to set up on sites that are hard to attack anyway; without this step the setup would get the blame.
- **Full buys only**, so money does not decide the round.
- **Only utility placed before the attack shows itself.** Utility used in reaction to an attack would swap cause and effect.
- **Rounds of one map are not independent**, so errors are clustered by map played.
- **38 questions were asked at once.** An answer counts as proven only if it survives a Benjamini-Hochberg correction for all of them *and* holds in both halves of the calendar.

Would this method notice a price if there was one, and keep quiet if there was none? We tried it on seasons of the made-up league from [section 5](#5-how-it-was-graded). In 400 seasons with a true price of 16 points it found 15.9 on average, called it proven in 394, and the 95% interval held the truth in 390. In 400 seasons without any price, something passed as proven in 4. (A [test](../pipeline/src/test/kotlin/dejavu/answer/AnswerBookTest.kt) repeats 40 of them.)

What survived in the real league is Cypher, and only early: **−16 points** of win probability (−21 to −11; first half −15, second half −17). Attacks into the setup won 55% of 1,252 rounds, attacks elsewhere 67% of 1,030; the gap of −16 is the one that remains when sites are compared with themselves. After 35 seconds the gap is −4 and no longer proven.

The brief takes the price for its map, which is what the rounds on that map say, steadied by those on all others, and multiplies it with the chance that the setup is there. Before Cloud9 played Leviatán the price for Haven stood at 14 points and tex was 64% likely to set up on C, so the map said "−9 pts early" on C. Like every number on the map, that is for the rounds in which they brought the agent. The chance of that is printed next to it.

For Killjoy, Vyse, Chamber and Deadlock we **could not prove** a price. That is not the same as "it is free": for Killjoy anything from −10 to +1 fits the data. The brief prints that range and draws no conclusion. It does the same for a single map: where the league's price is proven but the range for this map includes zero, the brief says so and puts no number on the sites.

**The whole tool on trial.** Take every early attack on a Cypher in the graded matches and look up what we had said about the site. Where the forecast gave the setup even odds or better, how much worse did attackers do than on the same site otherwise?

| What the coach went by | Points | Interval | Rounds |
|---|---:|---:|---:|
| The brief, as printed the evening before | −14 | −29 to +1 | 251 |
| The brief, kept up to date during the match | −13 | −25 to −1 | 664 |

So following it round by round would have pointed away from bad attacks. For the printed page alone the effect looks the same, but 251 rounds are too few to prove it.

### Two hunches that did not pass

A price says where not to go. A coach would rather know where to go, so we tried two ways to pick the site to attack. Both are priced like the setups above, on early attacks in the graded matches, and judged together with the 38 questions.

| Attacking the site that | Points | Interval | Halves of the calendar | Rounds |
|---|---:|---:|---:|---:|
| this team should guard less than others do, by the forecast for 5 seconds in | −1 | −4 to +2 | +3, −5 | 3,613 |
| was won more often than usual in earlier matches while the same utility was up | +4 | 0 to +7 | +4, +3 | 4,457 |

The first is nothing. The second points the right way, but with 40 questions on the table luck alone produces about one like it, and in the later half of the calendar it cannot be told from zero. By the rule we hold every other answer to, it is not proven. So the brief outlines the rounds they lost with a setup and does not say where to go. The one site it names is the worst one to hit early, where the price above is proven.

Code: [`Hunches`](../pipeline/src/main/kotlin/dejavu/answer/Hunches.kt).

### Tells

Where a team attacks does not repeat, but what they open with gives it away. Which site the round goes to after a given piece of opening utility is learned league-wide and removes 14% of the error of the plain site split on matches it had not seen. The brief shows it only when it moves a site by ten points or more. Traps and cameras are left out, however much they give away: a tell is only worth something to those who can see it.

Code: [`Answers`](../pipeline/src/main/kotlin/dejavu/answer/Answers.kt), [`Advice`](../pipeline/src/main/kotlin/dejavu/answer/Advice.kt), [`Tells`](../pipeline/src/main/kotlin/dejavu/answer/Tells.kt).

## 8. Money, and the match itself

**What they can afford.** Utility costs credits, so a habit is rarer on an eco. For every ability we learn from earlier matches how far each kind of round moves the odds, as a shift $\delta$ in log-odds that is the same for all players:

$$\text{logit}\,p_{\text{eco}} = \text{logit}\,p + \delta_{\text{eco}}$$

Rare abilities borrow from similar ones. The coach picks the kind of round and the percentages follow. On the graded matches:

| Round | Said for any round | Said knowing the money | It happened |
|---|---:|---:|---:|
| Pistol | 50% | 44% | **42%** |
| Eco | 50% | 38% | **35%** |
| Half buy | 51% | 49% | **52%** |
| Full buy | 50% | 52% | **56%** |

**Round by round.** After each round of today the forecast moves toward what was seen. With $c$ for how sure it was and $x = 1$ if the habit showed up, $0$ if not:

$$p \leftarrow p + \frac{x - p_{\text{this kind of round}}}{c + 1}, \qquad c \leftarrow c + 1$$

Loose habits move quickly, firm ones slowly, and a trip that is missing on an eco hardly counts. From the second round on, this raises the share of error removed from 6.3% to 9.4% for defensive setups and from 5.6% to 8.1% for openings.

**Losing does not make them stop.** We expected teams to drop a habit after a lost round. From one full buy to the next, a habit that had just been seen came back 69% of the time after a loss (2,180 rounds) and 70% after a win (5,114). So the model has no term for it.

The browser does not repeat these formulas. The engine is a Kotlin Multiplatform module: compiled for the JVM it runs the backtest above, compiled to JavaScript it runs on the coach's screen. The number that moves during a match comes from the code that was graded, and the same tests run on both.

Code: [`Budget`](../engine/src/commonMain/kotlin/dejavu/engine/Budget.kt).

## 9. The rehearsal

A brief says what will come. To play against it, a team needs an opponent who does it. The real one has no time for that, and the next best practice partner plays like itself. So five people take the places of the five opponents, and a voice in one ear tells each of them what that player did.

### From a round to orders

The feed says where a player was, second by second, and what they used, when and where. Nobody can do all of that by ear. So a round is cut down to what a person can do:

- **The first half minute.** By then the teams have met, and no round is like another. After 30 seconds the voice says "Now play freely".
- **Before the round** up to four abilities, one after the other. The voice names the next one when there was time for the last: a second to react, the way there from the spawn or from the ability before, around the walls, and three seconds to put it down.
- **During the round** up to three walks and three abilities, and two seconds between any two abilities.

Which walks? A walk leads from one place to another, and both are places where the player stopped, turned, set off or used something. It begins at a full or a half second. A plan has up to three such walks, and there has to be time to speak them and to walk them. Among these plans, the program looks for the one whose listener does the most abilities at the right place, within 3 m of where the player stood, and then stays closest to the player, second by second. It counts on somebody who needs a second to react and then runs at 5.4 m/s, the speed with a [Vandal](https://wiki.playvalorant.com/en-us/Vandal) or [Phantom](https://wiki.playvalorant.com/en-us/Phantom) in hand. It knows to a hundredth of a second how long each recording takes: an order for a walk ends when the walk has to begin, and "now" falls on the moment the ability was used. No two things are said at once. A walk that brings a listener hardly any closer is left out.

The way of a walk is the one the player took, without the loops, and around the walls. The feed can be silent about a player for seconds. If the straight line between two sightings leads through a wall, the walk goes around it, unless nobody could have been that fast (8 m/s). A place gets the name of the callout that is closest on foot. Between two rooms it is the one that can be seen from there.

The orders are not taken at their word. [`Check`](../rehearsal/src/commonMain/kotlin/dejavu/rehearsal/Check.kt) goes over each of them once more and looks for what a person could not do: too far for the time, two things said at once, too many orders. It counts on the same pace, so it finds mistakes in the plan, not in our idea of a person. The rehearsals before the graded matches have 120,615 seats, and a seat is one player in one round. Somebody who does everything they are told takes 1.9 walks, is 3.2 m away from where the player was, on average over the half minute, and uses 83% of what the player used. The check found no order during a round that a person could not do.

**Before the round the time can run out.** A buy phase has 30 seconds, and at 0:05 everybody has to be in place. Before 57% of the rounds, at least one of the five needs longer than that. So the page of the coach asks for a pause: somebody stops the match timer until all five are ready.

**What the orders cannot say** is where an ability lands. The feed knows where a player stood and which way they looked, not where the dart went. So the map marks the place and the direction and nothing else. For smokes that are set on a map (Omen, Brimstone, Clove, Astra) that is only the place where the player stood.

### Which rounds

The rounds come from the last three matches of that team on this side of the map, none older than 180 days, and only from rounds with the five agents they brought last: a lobby keeps its agents. With fewer than 12 such rounds there is no rehearsal.

Six of them are played. Every numbered habit shows up about as often as we expect it in the match: one with 70% in four rounds of six. So it also stays away now and then, as it will. [`Dealer`](../rehearsal/src/commonMain/kotlin/dejavu/rehearsal/Dealer.kt) begins with a few hands of six and swaps rounds for as long as that makes a hand better: first the habits have to come up as often as they should, then as much as possible of everything on film should happen in one of the six. Then it shuffles them.

### What it is worth

Somebody practices the evening before. How much of what the opponent then uses in the first half minute have they met: the same ability, from within 5 m of the same place? We counted that for 2,442 halves in 465 of the graded matches, 230,061 abilities. In the other 26 there was too little film, of the team itself or of others to compare it with. As everywhere on this page, the evening before knows nothing of the match.

Nobody has film of scrims. A scrim here is six or twelve rounds from the last matches of another team on this side of the map, picked at random, and the number is the average over every possible pick.

| The evening before | 6 rounds | 12 rounds |
|---|---:|---:|
| A scrim against any other team | 19.7% ± 0.4 | 26.1% ± 0.5 |
| A scrim against one of the five teams with the most similar agents | 26.9% ± 0.6 | 35.3% ± 0.7 |
| The best rounds of such a team, played without a mistake | 31.8% ± 0.7 | 38.2% ± 0.8 |
| **Five friends who do 70% of their orders** | **35.5%** | **44.0%** |
| Five friends who do all of them | 42.4% | 49.8% |
| Everything on film that the rounds are picked from | 56.8% | 56.8% |

Side by side, five friends who do 70% of their orders show 8.6 points more than the scrim against a similar team (± 0.6) and 3.7 more than its best rounds (± 0.6).

**The bar was set before anybody tried.** From the same count follows how many of the orders have to work before a rehearsal shows more than even the best rounds of a similar team would. For six rounds, that is 60% with five or four friends and 75% with three. With two, it is never enough. The app counts it after every rehearsal: in the replay of the game, somebody says for each order whether that ability was used within 5 m and 3 seconds. What cannot be seen counts as not done.

**To meet something is not to learn it.** Nobody has measured whether a rehearsal wins rounds, and neither have we.

### Five phones without a connection

All five see the same clock in the game. When it shows 0:05 before the round, everybody taps once, and each phone counts "three, two, one" by itself. From then on the page follows the clock of the sound, so that a phone that is a moment late to begin with catches up before the first word. [`evening.mjs`](../web/tools/evening.mjs) plays it with five browsers and compares.

Code: [`Director`](../rehearsal/src/commonMain/kotlin/dejavu/rehearsal/Director.kt), [`Voice`](../rehearsal/src/commonMain/kotlin/dejavu/rehearsal/Voice.kt), [`Coverage`](../pipeline/src/main/kotlin/dejavu/export/Coverage.kt).

## 10. What we chose by hand

Most numbers in the model are learned from earlier matches. These are not. We picked them with the data in view, so here is what happens when they move.

| Choice | Ours | Moved |
|---|---|---|
| Two uses are the same spot | circles of 3 m | 2 m: said 51%, happened 52%. 4 m: said 51%, happened 53%. (3 m: 50% and 52%) |
| An attack is early | in the first 35 seconds | The price of a Cypher setup is −18 for 25 seconds, −16 for 30, −15 for 40 and −14 for 45 |
| A full buy | 18,000 credits of equipment on the team | −15 from 15,000, −17 from 20,000 and −17 from 22,000 |
| An eco | below 10,000 credits | Below 8,000: said 34%, happened 32%. Below 12,000: 40% and 38%. (10,000: 38% and 35%. Measured by moving [`Round.ECO`](../pipeline/src/main/kotlin/dejavu/model/Rounds.kt) and exporting again) |
| Lock, Likely, Lean | 70%, 50%, 30% | Names for parts of one scale. The forecast is right all along it ([chart](https://gyulbbe.github.io/202612_cloud9/#/proof)) |
| Setup ends | 15 seconds into the round | What is used later is graded as a tendency of its own: it does not repeat (0.1%) |
| Enough film | 8 rounds of the player on the agent; 4 for plants and pistol buys; 1 map for picks | Below that there is no forecast |
| Orders for one person | 3 walks | Without any a listener is 16 m away from the player, with one 5.4 m, with two 3.6, with three 3.1, with four 3.0 (on every 40th round of the film) |
| | 3 abilities during the round, 4 before it | With two during the round they use 81% of what the player used, with three 85%, with four 85% |
| How somebody walks | a second to react, then 5.4 m/s | Whoever needs two seconds is 3.6 m away instead of 3.1, whoever needs three 4.5 m |
| The same thing to somebody who runs into it | from within 5 m | 3 m: five friends who do 70% show 28.8%, a similar scrim 19.6%, its best rounds 23.0%, and the bar is 50%. 8 m: 42.5%, 34.8%, 41.3% and 70%. (5 m: 35.5%, 26.9%, 31.8% and 60%. Measured by moving [`Dealer.ALIKE`](../rehearsal/src/commonMain/kotlin/dejavu/rehearsal/Dealer.kt) and exporting again) |

## 11. What we do not claim

- **The −16 points are an association, not an experiment.** Comparing a site with itself removes the obvious explanation, not every one: with a Cypher setup there may also be more defenders there.
- **New line-ups are strangers.** With fewer than 8 rounds of film of a player on an agent there is no forecast for their utility, and the brief does not list what is missing. Only when it has nothing at all to say about a side does it show what an average team does there, and says that this is all it is.
- **Old film fades.** The demo prepares a *next* match only for teams that played in the last 180 days of the data. For the 2025 Americas teams it ends in August 2025, and we prefer no page to a confident one about a roster that no longer exists.
- **Playing the same opponent twice changes them.** The model does not know that they know.
- **The feed has no sound, no crosshair and no comms.** Nothing here is about aim or calls.

## 12. Data and credits

- Match data by [GRID](https://grid.gg), provided for this hackathon. © GRID eSports GmbH and Riot Games. Ability supplements © 2026 Cloud9 Esports, Inc. The match data is not in this repository. The published demo, on the `gh-pages` branch, holds what its pages show: counts per square meter, shares, and marks per round for matches of Cloud9, Cloud9 GC and their opponents, and the orders for 30 rounds to play. For the one round on the first page, it also has where all ten players were in the first half minute.
- Callout names and their coordinates come from the community project [valorant-api.com](https://valorant-api.com), retrieved on December 25, 2026. They are the in-game region names.
- The floor plans are ours. Nobody handed us a picture of the maps: where ten players walked for forty thousand rounds is floor, and where nobody ever stood is wall ([`Footprint`](../pipeline/src/main/kotlin/dejavu/maps/Footprint.kt)). Only places where the feed shows somebody count. A straight line between two of them often cuts a corner through a wall.
- The English voice is [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open model under the Apache License 2.0. [`tools/voice`](../tools/voice) had it say each of the 674 phrases once, and the app plays the recordings. In Korean, the voice of the visitor's own device speaks.
- Déjà Vu isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties.

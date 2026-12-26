# Déjà Vu

**You found their habits. Now play against them.**

[Take a seat](https://gyulbbe.github.io/202612_cloud9/) · [Film, three minutes](https://youtu.be/fVgbkykZGs0) · [Tonight: NRG on Haven](https://gyulbbe.github.io/202612_cloud9/#/rehearse/2843069-97-haven-defense) · [The coach's board](https://gyulbbe.github.io/202612_cloud9/#/brief) · [Does it work?](https://gyulbbe.github.io/202612_cloud9/#/proof) · [Methodology](docs/METHODOLOGY.md) · [Built with JetBrains tools](AI_SHOWCASE.md)

![The same second of the same round on two phones and on the coach's map: Viper is told to go to A Link, Sova hears “now” for a dart](docs/images/tonight.webp)

American football teams have a scout team. It spends the week playing the next opponent, so that nobody meets that opponent for the first time on Sunday. A VALORANT team has a report about tomorrow's opponent, and then it practices against somebody else.

Déjà Vu turns five friends into tomorrow's opponent. Each of them opens a page on their phone and puts in one earbud. A voice tells them where to go and what to use, as it happened in a round that this opponent really played: *"Go to C Garage. Molly. Three, two, one, now."* For half a minute they are NRG. Then everybody plays as they like. The team that practices does not know what is coming.

Six rounds take about thirteen minutes. There is no app, no account and nothing to study. The phones do not have to know of each other, because the clock of the game keeps them together.

This is our entry for the Cloud9 x JetBrains hackathon *Sky's the Limit* (category 1). Its examples are matches of Cloud9 and Cloud9 GC.

## Who it is for

- **A VALORANT or Game Changers team with a coach, but without an analyst or a second team.** "Five friends" are whoever has time tonight: substitutes, academy players, staff, or friends. They only have to know how to play the game.
- **A team whose opponent is on no film.** For five of the nine opponents of Cloud9 GC, the data had no earlier match on these maps. Then a coach [writes down](#a-round-of-your-own) what they saw on a stream, and five friends play that. It works for a play of your own, too.
- **Fans.** Five of them can play a round that NRG really played, without having seen the match.

## An evening with it

1. **Find.** [The board](https://gyulbbe.github.io/202612_cloud9/#/brief) shows what tomorrow's opponent will do again on each map, and how likely it is.
2. **Choose.** Pick a map and a side. The app deals six rounds from their last three matches there, with the same five agents. A habit comes up in them about as often as we expect it tomorrow. If s0m's wall came every time, your team would learn something that is not true. (The public demo has seven of these evenings, on Haven, Corrode and Split.)
3. **Sit.** Five friends scan a code each. A made-up round gets them used to the voice.
4. **Face it.** Your team plays against them in a private custom game that everybody in it has agreed to. The voice tells each friend what to put down in the buy phase, and the host pauses the match timer until all five are ready. At 0:05 on its clock they tap, and the voice counts them in.
5. **Count.** The game has recorded a replay. Go through the orders in it with two keys, and you know how much of the opponent your team has met.

**Alone, right now:** [the first page](https://gyulbbe.github.io/202612_cloud9/) gives you the seat of s0m, Viper for NRG, for one round. It takes a minute.

## What an evening is worth

The forecast below was graded on 491 matches. For 465 of them there was enough film to ask one more thing: how much of what a team used in the first half minute could its opponent have met the evening before, the same ability from the same place?

| The evening before | 6 rounds | 12 rounds |
|---|---:|---:|
| Scrim against any other team | 20% | 26% |
| Scrim against one of the five teams with the most similar agents | 27% | 35% |
| **Five friends who do 70% of what they are told** | **36%** | **44%** |

All of this is counted on film. Nobody has film of scrims, so a scrim here is as many rounds from the matches of such a team, picked at random.

Can a person do what the voice says? We turned 120,615 seats into orders, and a seat is one player in one round. Whoever does everything they are told is 3.2 m away from where the player was, on average, and uses 83% of what the player used. Once a round has started, our check finds no order that comes too fast: everybody gets a second to react, and then runs as fast as one does with a rifle in hand. Before it, putting everything down can take longer than the buy phase. That is what the pause is for.

What we do not know: how many orders five people get right, and whether such an evening wins rounds. To meet something is not to learn it.

## Why a forecast picks the rounds

A scouting report says "they do this 74% of the time". Next match, it is 60%. We replayed those 491 matches in the order of the calendar to see how much of a report survives. On 25 of the 37 questions we asked about every team, percentages counted from film predicted the next match *worse* than assuming the opponent is an average team, by more than luck explains.

So Déjà Vu looks for habits: one player using the same ability from the same place, round after round, far more often than others do. It says how likely each one is in the next match and puts the rest aside. For the habits it calls a lock, film said 88%, Déjà Vu said 83%, and they happened in 82% of rounds.

![The evening before NRG play Cloud9: 899 uses of utility by NRG defending on Haven gather into two things they will do again if s0m picks Viper, and two worth a look](docs/images/again.webp)

The board is there for the whole match day:

- **The evening before.** Who puts what where, how likely it is tomorrow if they pick that agent, how often everybody else does it, and how attacks did against it: "With it, attacks won 4 of 10 on A, 0 of 5 on B, 4 of 7 on C." It picks the film to watch as well: "6 of their 65 rounds: 7 of 84 minutes." Ask for a pistol round, an eco or a full buy and the percentages follow. One button prints everything.
- **During the match.** Say who is on which agent, and the habits of an agent that stayed home step aside. After a round, tap its number and say which habits you saw. The forecast follows.
- **Afterward.** Replay the match round by round and see what we said against what they did. Nine briefs on opponents of Cloud9 and Cloud9 GC had a habit that got its chance. They expected 25 sightings each and were off by 2 on average. [All nine are listed](https://gyulbbe.github.io/202612_cloud9/#/proof), the good days and the bad. Nine more had nothing to count, and the page says why.
- **Us.** Read what your own team gives away.

Often there is nothing to say. Most of what a team does is what every team does, and then the brief says so instead of filling the page.

Everything is in English and in Korean. The country of the visitor's IP address decides which comes first, or the language of the browser if nobody can tell the country. A button at the top right switches, and that choice stays.

## What it found

| | |
|---|---|
| **Setups repeat, positions fade** | Where a defender stands is worth knowing when the barriers drop and worth next to nothing 45 seconds later. |
| **Who holds the Operator repeats, where does not** | The Operator heatmap says next to nothing about the next match. |
| **Money matters, losing does not** | The same habits show up in 56% of full buys and 35% of ecos. After a lost round teams repeat them about as often as after a won one. |
| **Early attacks into Cypher win less often** | Attacks that reach a site in the first 35 seconds win 16 percentage points less often with Cypher set up on it (95% range: 11 to 21). For Killjoy, Vyse, Chamber and Deadlock we could not prove a difference. |
| **Openings give the site away** | Which site they attack does not repeat, but their opening utility tells you while it happens. A Killjoy turret in Mid Shops on Pearl: the round goes to B 68% of the time, not the usual 49% ([on the board](https://gyulbbe.github.io/202612_cloud9/#/brief/2972883/52324/pearl/attack)). |
| **Where to go instead, the data does not say** | We tested two ways to pick the site to attack: where they should stand thin, and where the same setup fell before. Neither passed. So a brief shows the rounds they lost with a setup and leaves the plan to the coach. |

How each of these was measured, and what we do not claim: [Methodology](docs/METHODOLOGY.md). The main tables: [Results](docs/results/README.md).

## A round of your own

You saw something on a stream that is on no film, or your team has a play of its own? [Write it down in the browser](https://gyulbbe.github.io/202612_cloud9/#/write), line by line, by the clock of the game. Point at the map for a place. The page marks at once what nobody could do, and says why:

![A round that a coach is writing for Viper on Haven. Below the walk to A Site it says "74 meters in 3 seconds is too far", and on the map a dotted line shows the way around the walls](docs/images/write.webp)

When every line is possible, there is a code for each of the five friends. It works on all 13 maps, against any team. (The voice has no words yet for the abilities of Hush, Iso, Miks, Veto and Waylay, so those five only walk.)

Whoever writes code does the same in Kotlin, one short file for each round:

```kotlin
val havenDefense = defense("haven") {
    seat("viper") {
        setUp("toxic-screen", "B Site")
        start("C Link")
        walk("1:33", "C Garage")
        use("1:18", "snake-bite")
    }
}
```

![The round in IntelliJ IDEA. In the seat below, a walk is underlined in red: "Too far: 71 meters in 2 seconds. A person needs about 15." On the right, the page on which a friend hears "Go to C Garage"](docs/images/plugin.webp)

[Our plugin for IntelliJ IDEA](plugin) reads it while you type. It underlines what nobody could do, knows the names of the places on all 13 maps, and puts a run icon next to every seat. Click it, and you hear what your friend will hear.

Either way, the whole round fits into the address of a page, so a link or a code is enough to hand it on. No server ever sees it.

## Run it

You need JDK 21 and Node 22.

**The app, without match data.** The demo's aggregates are enough:

```sh
./gradlew jsNodeProductionLibraryDistribution           # the forecast and the orders, Kotlin to JavaScript
cd web
npm ci
npm run demo-data                                       # copies the aggregates of the published demo
npm run dev                                             # http://localhost:5177
```

**Everything, with the hackathon data.** Clone the data next to this repository, or point `STL_DATA_DIR` at it:

```sh
./gradlew :pipeline:installDist
pipeline/build/install/pipeline/bin/pipeline extract    # 857 feeds, 157 GB of JSON unpacked: one to two minutes
pipeline/build/install/pipeline/bin/pipeline study      # does knowing the player beat assuming they are average?
pipeline/build/install/pipeline/bin/pipeline export     # the app's data and docs/results: one to two minutes
```

`export` covers the matches of Cloud9 and Cloud9 GC, like the demo. `export --all` covers every team in about the same time: all 491 graded matches, a brief for the next match against each of the 67 teams that played in the last 180 days of the data, and 3,358 evenings to play.

In IntelliJ IDEA, open the folder; the run configurations are in `.run`.

## How it is built

```mermaid
flowchart LR
  feed[(GRID feed)] --> pipeline
  subgraph kotlin [Kotlin]
    rounds["rounds<br/>written by hand"] --> pipeline["pipeline<br/>film, habits, backtest"]
    engine["engine<br/>the forecast"]
    rehearsal["rehearsal<br/>from a round to orders"]
    plugin["plugin<br/>for IntelliJ IDEA"]
  end
  engine -- JVM --> pipeline
  rehearsal -- JVM --> pipeline
  rehearsal -- in the editor --> plugin
  pipeline -- aggregates --> web
  engine -- JavaScript --> web["web<br/>the coach's board,<br/>the friends' phones"]
  rehearsal -- JavaScript --> web
```

| | |
|---|---|
| [`engine`](engine/src/commonMain/kotlin/dejavu/engine) | The forecast. Kotlin Multiplatform without dependencies: graded on the JVM, used in the browser. |
| [`rehearsal`](rehearsal/src/commonMain/kotlin/dejavu/rehearsal) | What a person can hear in time and walk in time, and which rounds to play. The same code makes the orders on the JVM, speaks them on the phone, and marks what nobody could do in the browser and in the editor. No dependencies either. |
| [`rounds`](rounds/src/main/kotlin/dejavu/rounds) | Rounds that somebody wrote by hand. |
| [`plugin`](plugin) | Those rounds in IntelliJ IDEA: red underlines, a run icon, completion. Built by Junie. |
| [`pipeline`](pipeline/src/main/kotlin/dejavu) | Feed to rounds, rounds to habits, the walk-forward backtest, what a setup costs, the export. |
| [`web`](web/src) | React, TypeScript and Tailwind. The maps are drawn from where players walked. Every word on screen is in [`language`](web/src/language), in English and in Korean. |
| [`tools/voice`](tools/voice) | Records the 674 things the voice can say. |
| [`docs`](docs) | Methodology, generated results, and every brief that Junie got. |

All of it was made for this hackathon. The first commit is from December 25, 2026. One person directed AI agents, and [the tools of JetBrains](AI_SHOWCASE.md) checked what the agents wrote.

## How it is checked

| | |
|---|---|
| Kotlin tests | Those of the forecast and of the orders run on the JVM and again in JavaScript. The pipeline's use a made-up league, because match data never enters this repository. Two of them turn the future upside down and check that no forecast moves. Others plant habits and prices, and check that we find those and nothing else. Eight properties have to hold for 2,000 random cases each. |
| [A second forecast](docs/junie/5-from-the-text-alone.md) | Junie, JetBrains' coding agent, wrote the forecast again from [the methodology](docs/METHODOLOGY.md#to-build-it-again) alone. [A test](pipeline/src/test/kotlin/dejavu/habit/RebuildTest.kt) compares one of its programs with the engine: 88,735 forecasts in 41 made-up leagues, all the same. |
| `./gradlew :koverLog :koverVerify` | [Kover](https://github.com/Kotlin/kotlinx-kover) counts what these tests run: 96% of the lines of Kotlin. Below 90% [the check on GitHub](.github/workflows/check.yml) fails. |
| Web tests | What goes on a brief, how it is graded, when the voice speaks, and which language a visitor gets. |
| `./gradlew -p plugin test` | Opens rounds in IntelliJ IDEA without a window and looks at what is red, where the icons are and what completion offers. [On GitHub](.github/workflows/plugin.yml), JetBrains' plugin verifier reads the result, too. |
| `npm run evening` | Five browsers that pretend to be phones play a round: they sit down, tap at 0:05, hear the right words at the right second, and count what worked. Then a coach writes a round, and the page has to say what nobody could do. |
| `npm run match-day` | Does what a coach does on a match day and checks that the screen answers. Also [on GitHub](.github/workflows/check.yml), for every push to `main` and every pull request, against the published data. |
| `npm run tour` | Opens every view of the app, in English or in Korean, and looks for errors, odd text, forgotten translations, marks off the map and briefs that do not fit on one sheet of paper. Every fiftieth view also gets an accessibility audit. |
| `node tools/inspect.mjs <IDEA>` | IntelliJ IDEA reads the whole project without opening a window. |
| `node tools/rebuild.mjs 5` | Five sessions of Junie write the forecast from the methodology once more, and the test compares their numbers with ours. |

The last six need Google Chrome, IntelliJ IDEA, or Python 3 and the Junie CLI on your machine.

## Data, licenses, credits

The code is under the [MIT license](LICENSE).

Match data by [GRID](https://grid.gg). © GRID eSports GmbH and Riot Games. Ability supplements © 2026 Cloud9 Esports, Inc. The raw data is not part of this repository. A [commit hook](.githooks/pre-commit) helps to keep it that way: `git config core.hooksPath .githooks` turns it on. The published demo shows aggregates and round marks for matches of Cloud9, Cloud9 GC and their opponents. Until a visitor chooses a language with the button, the browser asks [country.is](https://country.is) which country their IP address is from.

Callout names come from [valorant-api.com](https://valorant-api.com). The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo), under the SIL Open Font License. The English voice is made with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0).

Déjà Vu is a hackathon entry. It is not made or endorsed by Cloud9, JetBrains, GRID or Riot Games. Déjà Vu isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

# Déjà Vu

**Scouting tools show what they did. This one shows what they'll do again.**

[Open the demo](https://gyulbbe.github.io/202612_cloud9/) · [Does it work?](https://gyulbbe.github.io/202612_cloud9/#/proof) · [Methodology](docs/METHODOLOGY.md) · [Built with JetBrains tools](AI_SHOWCASE.md)

![The evening before NRG play Cloud9: 899 uses of utility by NRG defending on Haven gather into two things they will do again if s0m picks Viper, and one worth a look](docs/images/again.webp)

A scouting report says "they do this 74% of the time". Next match, it is 60%. We replayed 491 professional VALORANT matches to see how much of a scouting report survives. On 25 of the 37 questions we asked about every team, percentages counted from film predicted the next match *worse* than assuming the opponent is an average team, by more than luck explains.

Déjà Vu looks for habits: one player using the same ability from the same place, round after round, far more often than others do. It says how likely each one is in the next match and puts the rest aside. For the habits it calls a lock, film said 88%, Déjà Vu said 83%, and they happened in 82% of rounds.

Built for Cloud9's VALORANT and Game Changers coaches, for the Cloud9 x JetBrains hackathon *Sky's the Limit* (category 1).

## What a coach does with it

**The evening before.** Pick the opponent. It opens on the map and side with most to say. Hundreds of dots of film gather into a handful of spots: who puts what where, how likely it is tomorrow if they pick that agent, how often everybody else does it, and how attacks did against it: "With it, attacks won 4 of 10 on A, 0 of 5 on B, 4 of 7 on C." Where running into a setup early has a proven price, the brief opens with it: "Worst site to hit in the first 35 seconds: C, −9 points of win chance if tex picks Cypher." Then it plans your evening: "Watch 6 of their 65 rounds first: 7 of 84 minutes." They lost those with the habits on the map, and the list says which site the attack got onto and when. Open a habit for all its rounds. Ask for a pistol round, an eco or a full buy and the percentages follow. Print it: one sheet per map and side, or all of them with one button.

**During the match.** Say who is on which agent, and the habits of an agent that stayed home step aside. After a round, tap its number and say which habits you saw, or tap once for none of them. It all fits on the screen of a phone. The forecast follows: five rounds without FlyQuest Red's Viper wall take it from 71% to 30%.

**Afterward.** Replay the match round by round and see what we said against what they did. Nine briefs on opponents of Cloud9 and Cloud9 GC had a habit that got its chance. They expected 25 sightings each and were off by 2 on average. [All nine are listed](https://gyulbbe.github.io/202612_cloud9/#/proof), the good days and the bad.

**And before all that:** switch the team to **Us** and read what Cloud9 gives away, and what an opponent who sees it will know about the round.

Often there is nothing to say. Most of what a team does is what every team does, and then the brief says so instead of filling the page.

The app speaks English and Korean. The country of the visitor's IP address decides which comes first, or the language of the browser if nobody can tell the country. A button at the top right switches, and that choice stays.

## What it found

| | |
|---|---|
| **Setups repeat, positions fade** | Where a defender stands is worth knowing when the barriers drop and worth next to nothing 45 seconds later. |
| **Who holds the Operator repeats, where does not** | The Operator heatmap says next to nothing about the next match. |
| **Money matters, losing does not** | The same habits show up in 56% of full buys and 35% of ecos. After a lost round teams repeat them about as often as after a won one. |
| **Early attacks into Cypher win less often** | Attacks that reach a site in the first 35 seconds win 16 percentage points less often with Cypher set up on it (95% range: 11 to 21). For Killjoy, Vyse, Chamber and Deadlock we could not prove a difference. |
| **Openings give the site away** | Which site they attack does not repeat, but their opening utility tells you while it happens. A Gekko flash from A Pipes on Icebox: the round goes to A 79% of the time, not the usual 55%. |
| **Where to go instead, the data does not say** | We tested two ways to pick the site to attack: where they should stand thin, and where the same setup fell before. Neither passed. So a brief shows the rounds they lost with a setup and leaves the plan to the coach. |

How each of these was measured, and what we do not claim: [Methodology](docs/METHODOLOGY.md). The main tables: [Results](docs/results/README.md).

## Run it

You need JDK 21 and Node 22.

**The app, without match data.** The demo's aggregates are enough:

```sh
./gradlew :engine:jsNodeProductionLibraryDistribution   # the forecasting engine, Kotlin to JavaScript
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
pipeline/build/install/pipeline/bin/pipeline export     # the app's data and docs/results, under a minute
```

`export` covers the matches of Cloud9 and Cloud9 GC, like the demo. `export --all` covers every team in the same time: all 491 graded matches, and a brief for the next match against each of the 67 teams that played in the last 180 days of the data.

In IntelliJ IDEA, open the folder; the run configurations are in `.run`.

## How it is built

```mermaid
flowchart LR
  feed[(GRID feed)] --> pipeline
  subgraph kotlin [Kotlin]
    pipeline["pipeline<br/>rounds, spots, backtest, answers"]
    engine["engine<br/>the forecast"]
  end
  engine -- JVM --> pipeline
  pipeline -- aggregates --> web
  engine -- JavaScript --> web["web<br/>the coach's screen"]
```

| | |
|---|---|
| [`engine`](engine/src/commonMain/kotlin/dejavu/engine) | The forecast. Kotlin Multiplatform without dependencies: graded on the JVM, used in the browser. |
| [`pipeline`](pipeline/src/main/kotlin/dejavu) | Feed to rounds, rounds to habits, the walk-forward backtest, what a setup costs, the export. |
| [`web`](web/src) | React, TypeScript and Tailwind. The maps are drawn from where players walked. Every word on screen is in [`language`](web/src/language), in English and in Korean. |
| [`docs`](docs) | Methodology and generated results. |

## How it is checked

| | |
|---|---|
| Kotlin tests | The engine's run on the JVM and again in JavaScript. The pipeline's use a made-up league, because match data never enters this repository. Two of them turn the future upside down and check that no forecast moves. Others plant habits and prices, and check that we find those and nothing else. Eight properties have to hold for 2,000 random cases each. |
| [A second forecast](docs/junie/5-from-the-text-alone.md) | Junie, JetBrains' coding agent, wrote the forecast again from [the methodology](docs/METHODOLOGY.md#to-build-it-again) alone. [A test](pipeline/src/test/kotlin/dejavu/habit/RebuildTest.kt) compares its program with the engine: 88,735 forecasts in 41 made-up leagues, all the same. |
| `./gradlew :koverLog :koverVerify` | [Kover](https://github.com/Kotlin/kotlinx-kover) counts what these tests run: 96% of the lines of Kotlin. Below 90% [the check on GitHub](.github/workflows/check.yml) fails. |
| Web tests | What goes on a brief, how it is graded, and which language a visitor gets. |
| `npm run match-day` | Does what a coach does on a match day and checks that the screen answers. Also [on GitHub](.github/workflows/check.yml), for every push to `main` and every pull request, against the published data. |
| `npm run tour` | Opens every view of the app, in English or in Korean, and looks for errors, odd text, forgotten translations, marks off the map and briefs that do not fit on one sheet of paper. Every fiftieth view also gets an accessibility audit. |
| `node tools/inspect.mjs <IDEA>` | IntelliJ IDEA reads the whole project without opening a window. |
| `node tools/rebuild.mjs 5` | Five sessions of Junie write the forecast from the methodology once more, and the test compares their numbers with ours. |

The last four need Google Chrome, IntelliJ IDEA, or Python 3 and the Junie CLI on your machine.

## Data, licenses, credits

The code is under the [MIT license](LICENSE).

Match data by [GRID](https://grid.gg). © GRID eSports GmbH and Riot Games. Ability supplements © 2026 Cloud9 Esports, Inc. The raw data is not part of this repository. A [commit hook](.githooks/pre-commit) helps to keep it that way: `git config core.hooksPath .githooks` turns it on. The published demo shows aggregates and round marks for matches of Cloud9, Cloud9 GC and their opponents. Until a visitor chooses a language with the button, the browser asks [country.is](https://country.is) which country their IP address is from.

Callout names come from [valorant-api.com](https://valorant-api.com). The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo), under the SIL Open Font License.

Déjà Vu is a hackathon entry. It is not made or endorsed by Cloud9, JetBrains, GRID or Riot Games. Déjà Vu isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

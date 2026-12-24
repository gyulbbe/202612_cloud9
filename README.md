# Déjà Vu

**Every scouting tool shows what they did. This one shows what they'll do again.**

[Open the demo](https://gyulbbe.github.io/202612_cloud9/) · [Does it work?](https://gyulbbe.github.io/202612_cloud9/#/proof) · [Methodology](docs/METHODOLOGY.md) · [Built with JetBrains tools](AI_SHOWCASE.md)

![NRG defending on Haven, the evening before they play Cloud9: three habits on the map, each with its chance of coming back](docs/images/brief.png)

A scouting report says "they do this 75% of the time". Next match, they don't. We replayed 491 professional VALORANT matches to see how often that happens. For 27 of the 37 things teams scout, percentages counted from film predicted the next match *worse* than assuming the opponent is an average team.

Déjà Vu keeps the habits that come back, says how likely each one is, and leaves the rest out. When it calls something a lock, it happened in 87% of rounds.

Built for Cloud9's VALORANT and Game Changers coaches, for the Cloud9 x JetBrains hackathon *Sky's the Limit* (category 1).

## What a coach does with it

**The evening before.** Pick the opponent. The film gathers into a handful of spots on the map: who puts what where, how likely it is tomorrow, how often everybody else does it, and which rounds to look up on the VOD. Print it: one page per map and side.

**During the match.** Tap a square per round. The forecast follows, so by round five you know whether they came with something new.

**Afterward.** Replay the match round by round and see what we said against what they did. Twelve briefs on opponents of Cloud9 and Cloud9 GC said something we could check. Together they expected 431 sightings. There were 437. [All twelve are listed](https://gyulbbe.github.io/202612_cloud9/#/proof), the good days and the bad.

And before all that: switch the team to **Us** and read what Cloud9 gives away.

## What it found

| | |
|---|---|
| **Setups repeat, positions fade** | Where a defender stands is worth knowing when the barriers drop and worth nothing 45 seconds later. |
| **Who holds the Operator repeats, where does not** | The heatmap everybody draws says next to nothing about the next match. |
| **Only Cypher makes a site expensive** | Running into a Cypher setup in the first 35 seconds costs 16 points of win probability. For Killjoy, Vyse, Chamber and Deadlock nothing held up. |
| **Openings give the site away** | Which site they attack does not repeat, but their opening utility tells you while it happens. |

How each of these was measured, and what we do not claim: [Methodology](docs/METHODOLOGY.md). All numbers: [Results](docs/results/README.md).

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
pipeline/build/install/pipeline/bin/pipeline export     # the app's data and docs/results, 30 seconds
```

`export` covers the matches of Cloud9 and Cloud9 GC, like the demo. `export --all` covers every team.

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
| [`web`](web/src) | React, TypeScript and Tailwind. The maps are drawn from where players walked. |
| [`docs`](docs) | Methodology and generated results. |

## How it is checked

| | |
|---|---|
| Kotlin tests | 23 for the engine, run on the JVM and again in JavaScript; 40 for the pipeline, on a made-up league, because match data never enters this repository. |
| Web tests | 24 for what goes on a brief and how it is graded. |
| `npm run tour` | Opens all 1,129 views of the app and looks for errors, odd text, marks off the map and accessibility violations. |
| `npm run match-day` | Does what a coach does on a match day and checks that the screen answers. |
| `node tools/inspect.mjs <IDEA>` | IntelliJ IDEA reads the whole project without opening a window. |

## Data, licenses, credits

The code is under the [MIT license](LICENSE).

Match data by [GRID](https://grid.gg). © GRID eSports GmbH and Riot Games. It is not part of this repository, and a commit hook keeps it out. Callout names come from [valorant-api.com](https://valorant-api.com). The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo), under the SIL Open Font License.

Déjà Vu is a hackathon entry. It is not made or endorsed by Cloud9, JetBrains, GRID or Riot Games. Déjà Vu isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

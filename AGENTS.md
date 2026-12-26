# For agents working on Déjà Vu

Déjà Vu forecasts which habits a VALORANT team repeats in its next match, and turns rounds of that team into orders that five friends can play the evening before, each with a voice in one ear. Read [README.md](README.md) for what it does and [docs/METHODOLOGY.md](docs/METHODOLOGY.md) for how.

## The one rule that cannot be undone

**Match data never enters this repository.** Not the feeds, not an extract, not a "small sample for a test". GRID's license forbids it and this repository is public. (The demo's aggregates live on the `gh-pages` branch, written by `web/tools/publish.mjs`, and nowhere else.) `.githooks/pre-commit` blocks the obvious cases (`git config core.hooksPath .githooks`); do not work around it. Tests use the made-up league in `pipeline/src/test/kotlin/dejavu`: single rounds from `World.kt`, a whole season in which the truth is known from `Season.kt`.

## Layout

| Path | What | Depends on |
|---|---|---|
| `engine/` | The forecast. Kotlin Multiplatform, no libraries. All of it is in `commonMain`; `jsMain` hands it to the web app. | nothing |
| `rehearsal/` | A round somebody played → orders a person can hear in time and walk in time. Which rounds to play, what counts as done, routes around walls. Kotlin Multiplatform, no libraries. | nothing |
| `rounds/` | Rounds that somebody wrote by hand, made up and allowed in here. One Kotlin file each. | `rehearsal` |
| `pipeline/` | Feeds → rounds → habits → backtest → JSON for the app. Kotlin/JVM. | `engine`, `rehearsal`, `rounds` |
| `web/` | The coach's screen and the stand-ins' phones. React, TypeScript, Tailwind. | `engine` and `rehearsal` as JavaScript |
| `plugin/` | `rounds/` in IntelliJ IDEA: red underlines, a run icon, completion. A Gradle build of its own. | `rehearsal` |
| `tools/voice/` | Records what the voice says. Python, only needed when it has to say something new. | the lists in `rehearsal` |

Inside `pipeline`, packages build on each other in this order: `model`, `feed`, `maps`, `store`, `habit`, `answer`, `rehearse`, `export`.

## Commands

```sh
./gradlew :engine:jvmTest :rehearsal:jvmTest :pipeline:test  # Kotlin tests; CI also runs :engine:jsNodeTest and :rehearsal:jsNodeTest
./gradlew :koverLog :koverVerify                            # how much of the Kotlin code they run; below 90% fails
./gradlew jsNodeProductionLibraryDistribution                # engine and rehearsal for the web app
cd web && npm run typecheck && npm test && npm run build
npm run dev                                                 # then, in a second terminal:
npm run tour && npm run match-day                           # opens and prints every view; plays a match day
npm run evening                                             # five phones play a round, on time and in the right words; a coach writes one
npm run tour -- http://localhost:5177/ 1440 900 ko          # every view in Korean; also finds what nobody translated
./gradlew -p plugin test -PideaHome="<IntelliJ IDEA>"       # the plugin; without ideaHome it loads an IDE of 1.5 GB
```

Without match data, `npm run demo-data` in `web` fetches the aggregates of the published demo.

## How we work

- **No forecast sees the future.** `Walk` is the only place that hands out forecasts, and `WalkTest` guards it. All a brief knows about its own match is who plays and on which maps, and `BriefsTest` guards that. Anything learned (spots, temperaments, tells, prices) takes a `learnUntil`.
- **One engine.** Do not rewrite a formula in TypeScript. Add it to `engine` or `rehearsal` with a test and export it in `jsMain`.
- **Nobody is told to do what a person cannot do.** `Director` makes the orders, `Check` finds what is wrong with them, and `DirectorTest` compares the two on made-up rounds. On film, `pipeline export` counts: `practice.listeners.problems` in `record.json` has to be 0.
- **Practice, not cheating.** The voice is for private games in which everybody has agreed to it. Nothing here reads from the game client or writes to it.
- **The text says what the code does.** `RebuildTest` compares the engine with a program that Junie wrote from `docs/METHODOLOGY.md` alone. If you change the forecast, change the text too. Then `node tools/rebuild.mjs 5` has five sessions of an agent that has not seen the code write the program again.
- **Say only what the data shows.** If a number has no proof behind it, the screen says so. No invented tactical advice.
- **The same film gives the same files.** Export twice, compare: they must be byte for byte the same. Never let a `HashMap` decide an order, because the hash of an enum is another one in every run.
- Style with Tailwind classes; the few tokens are in `web/src/app.css`.
- American English. Players are "they": the data includes Game Changers.
- **Every word on screen is in `web/src/language`.** `en.tsx` says what there is to say, and TypeScript refuses a language that leaves something out. A new sentence needs its Korean twin in `ko.tsx`: 합니다체, names of players and teams in Latin letters, and never a particle right behind them ("s0m 선수가", not "s0m이"). Agents, maps, weapons, abilities and places have Korean names in `ko-names.ts`.
- Short, plain sentences on screen. On the board, coral is a forecast or a habit, gray is counted from film, blue is a chance per site. In a rehearsal, amber is always "you", white is what really happened, and coral stays a habit.
- A comment says why, never what.
- When you are done: tests pass, `npm run tour` reports 0 problems, and `node tools/inspect.mjs <IntelliJ IDEA>` has nothing to report.

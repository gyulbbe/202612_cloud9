# For agents working on Déjà Vu

Déjà Vu forecasts which habits a VALORANT team repeats in its next match. Read [README.md](README.md) for what it does and [docs/METHODOLOGY.md](docs/METHODOLOGY.md) for how.

## The one rule that cannot be undone

**Match data never enters this repository.** Not the feeds, not an extract, not a "small sample for a test". GRID's license forbids it and this repository is public. (The demo's aggregates live on the `gh-pages` branch, written by `web/tools/publish.mjs`, and nowhere else.) `.githooks/pre-commit` blocks the obvious cases (`git config core.hooksPath .githooks`); do not work around it. Tests use the made-up league in `pipeline/src/test/kotlin/dejavu`: single rounds from `World.kt`, a whole season in which the truth is known from `Season.kt`.

## Layout

| Path | What | Depends on |
|---|---|---|
| `engine/` | The forecast. Kotlin Multiplatform, no libraries. All of it is in `commonMain`; `jsMain` hands it to the web app. | nothing |
| `pipeline/` | Feeds → rounds → habits → backtest → JSON for the app. Kotlin/JVM. | `engine` |
| `web/` | The coach's screen. React, TypeScript, Tailwind. | `engine` as JavaScript |

Inside `pipeline`, packages build on each other in this order: `model`, `feed`, `maps`, `store`, `habit`, `answer`, `export`.

## Commands

```sh
./gradlew :engine:jvmTest :pipeline:test                    # Kotlin tests; CI also runs :engine:jsNodeTest
./gradlew :koverLog :koverVerify                            # how much of the Kotlin code they run; below 90% fails
./gradlew :engine:jsNodeProductionLibraryDistribution       # the engine for the web app
cd web && npm run typecheck && npm test && npm run build
npm run dev                                                 # then, in a second terminal:
npm run tour && npm run match-day                           # opens and prints every view; plays a match day
```

Without match data, `npm run demo-data` in `web` fetches the aggregates of the published demo.

## How we work

- **No forecast sees the future.** `Walk` is the only place that hands out forecasts, and `WalkTest` guards it. All a brief knows about its own match is who plays and on which maps, and `BriefsTest` guards that. Anything learned (spots, temperaments, tells, prices) takes a `learnUntil`.
- **One engine.** Do not rewrite a formula in TypeScript. Add it to `engine` with a test and export it in `jsMain`.
- **The text says what the code does.** `RebuildTest` compares the engine with a program that Junie wrote from `docs/METHODOLOGY.md` alone. If you change the forecast, change the text first. Then have an agent that has not seen the code write the program again ([the brief](docs/junie/5-from-the-text-alone.md)).
- **Say only what the data shows.** If a number has no proof behind it, the screen says so. No invented tactical advice.
- **The same film gives the same files.** Export twice, compare: they must be byte for byte the same.
- Style with Tailwind classes; the few tokens are in `web/src/app.css`.
- American English. Players are "they": the data includes Game Changers.
- Short, plain sentences on screen. Coral is a forecast or a habit, gray is counted from film, blue is a chance per site.
- A comment says why, never what.
- When you are done: tests pass, `npm run tour` reports 0 problems, and `node tools/inspect.mjs <IntelliJ IDEA>` has nothing to report.

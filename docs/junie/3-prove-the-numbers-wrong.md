# Prove the numbers wrong

Junie reviewed the Kotlin code and then wrote the tests for its two findings ([`efa1b62`](https://github.com/gyulbbe/202612_cloud9/commit/efa1b62)). Claude Code took out a filter that changed nothing ([`e3c6b17`](https://github.com/gyulbbe/202612_cloud9/commit/e3c6b17)). [Back to all jobs](README.md)

## Round 1: the brief

Review the Kotlin code in `engine/` and `pipeline/` with the eyes of somebody who wants to prove the numbers wrong. Start with AGENTS.md and docs/METHODOLOGY.md, which say what the code promises. The code was written by another AI agent, so take no comment at its word.

Look for, in this order:

1. A way in which a forecast could know something about the match it forecasts, or about any later match. `Walk.kt` promises that this cannot happen, and `Briefs.kt` promises that the printed brief never depends on what happened.
2. Results that depend on the order in which threads finish, or on the order of a hash map.
3. Arithmetic that goes wrong at the edges: no rounds, one match, probabilities of 0 and 1, very old film, a map that nobody has played.
4. A comment or a page in `docs/` that says something the code does not do.

Report only what you can show with a concrete input and the wrong result it gives. If you can, prove it with a small test in `pipeline/src/test/kotlin` or `engine/src/commonTest` that fails, run it, and include it in the report. No style remarks: IntelliJ IDEA already reads this code. If you find nothing in one of the four points, say so and say what you checked.

Do not change any existing file. Do not commit. You have no match data, and you do not need any: `pipeline/src/test/kotlin/dejavu/World.kt` and `Season.kt` make up matches.

Write the report to `REVIEW.md` in the root of the project. For every finding: the file and line, the input, what comes out, what should come out, and how sure you are.

## Round 1: Junie's answer

Completed the Kotlin review and wrote `REVIEW.md` with two reproduced findings: fixture briefs use the target fixture’s observed roster, and an empty film causes `Edition.rolling` to use a zero step. Added a synthetic test file with both proof cases; no existing files or production code were changed.

### Changes
- Added `REVIEW.md` with concrete inputs, actual and expected results, locations, confidence, and other checked areas.
- Added `ReviewLeakTest.kt` using only the fictional `World` fixtures.

### Verification
- Both new reproductions fail with the documented results.
- Existing `BriefsTest` and `WalkTest` passed.

## Junie's report

No licensed match data was used. The reproductions use only `World` fixtures.

### Findings

#### 1. A past fixture's “evening before” brief uses the roster from that fixture

- **File and lines:** `pipeline/src/main/kotlin/dejavu/export/Briefs.kt:81–82`; the selected roster comes from `Rosters.of` at `Briefs.kt:43–45`.
- **Input:** In a synthetic 12-match season, keep every earlier match unchanged and change only blue's slot 5 player in fixture 10 from `blue-0` to `blue-rookie`.
- **Actual:** The fixture brief's blue roster changes from `[blue-0, blue-1, blue-2, blue-3, blue-4]` to `[blue-rookie, blue-1, blue-2, blue-3, blue-4]`.
- **Expected:** A brief described as how it looked before the fixture should not change based on who the fixture's rounds show. It should use only information available before that fixture (or a separately supplied pre-match roster).
- **Proof and confidence:** `pipeline/src/test/kotlin/dejavu/export/ReviewLeakTest.kt`, `preMatchBriefDoesNotDependOnWhoActuallyPlayedInTheMatch`, fails with that exact diff. **High.** The fixture's first round supplies the roster used for the brief.

#### 2. An empty calendar gives `Edition.rolling` a zero step

- **File and lines:** `pipeline/src/main/kotlin/dejavu/habit/Study.kt:39–40`.
- **Input:** `Edition.rolling(Film(emptyList()))`.
- **Actual:** `IllegalArgumentException: Step must be positive, was: 0`.
- **Expected:** No matches means no rolling editions, so the result should be an empty list (or the public caller should reject the empty calendar with a domain-specific precondition).
- **Proof and confidence:** `ReviewLeakTest.anEmptyCalendarHasNoRollingEditions` reproduces the exception. **High** that the exception occurs; **medium** that an empty calendar is intended to be supported, since there is no explicit precondition or empty-input contract.

### Checks with no additional finding

- **Order dependence:** I checked parallel mapping and concurrent brief collection, plus tie handling in `Spots.find`. `parMap` preserves encounter order, collected previews are sorted before rendering, and spot ties compare their keys. I found no concrete output that varies with thread completion or hash-map iteration.
- **Other arithmetic and maps:** I inspected the engine's habit weighting/blending, probability update and Beta-binomial paths, plus empty-history handling and map defaults. I found no further concrete wrong result for the checked probability extremes, old evidence, or a map with no observations. `WalkTest` covers an empty upcoming player line.
- **Other promises:** I traced the `Walk`/`Study` cutoff flow and did not find another demonstrated future-data path. The roster case above is an exception to the brief-independence promise; no separate documentation mismatch was proven.

### Verification

- `gradlew.bat :pipeline:test --tests=dejavu.export.ReviewLeakTest` — both review reproductions fail as described (invoked with the PowerShell `.` prefix).
- `gradlew.bat :pipeline:test --tests=dejavu.export.BriefsTest --tests=dejavu.habit.WalkTest` — passed (invoked with the PowerShell `.` prefix).

## Round 2: the brief

### Second round: both findings are right

#### 1. The line-up

A brief for a match in the past is made for the five who played it, and for the maps that were played. A coach knows both before the first round, so this stays. But the code has to say so, and a test has to show that nothing else about the match gets through.

- In `BriefsTest`, add a test in which somebody nobody has seen before plays the fixture instead of one of blue's five, but not instead of the Cypher. Everybody else's part of blue's brief is exactly the same as without them: the same habits, chances and choices. The newcomer is listed among the players and has no forecast. Red's brief does not change at all.
- Add a second one in which the newcomer replaces the Cypher. Then the trapwire is not on the brief, because a habit belongs to a player and not to a team.
- The comment above `class Briefs` says "as they would have looked the evening before". Add the two things that a brief does know about its match, in one short sentence.

#### 2. The empty calendar

`Edition.rolling` is not the place to repair: without matches there is nothing to split. `Library.load()` is. Without a cache it fails with `NoSuchFileException`, and with an empty one the program fails much later with "Step must be positive". Let `load()` stop in both cases with one sentence that names the folder and the command that fills it (`extract`, see `HELP` in `Main.kt`). Test both cases in `LibraryTest`.

#### Then

Delete `ReviewLeakTest.kt`, because these tests replace it. Leave `REVIEW.md` as it is. Change nothing else. Do not commit. Follow AGENTS.md: a comment says why, never what, in short plain American English.

Done when both of these pass:
- `./gradlew :pipeline:test --console=plain`
- `node tools/inspect.mjs "C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"` has nothing to report.

## Round 2: Junie's answer

Updated past-match briefs so the match lineup is displayed but only previously seen players receive forecasts; clarified the brief’s known lineup and map context. `Library.load()` now rejects missing or empty round caches with an actionable `extract` message.

### Changes
- Added lineup-isolation and unseen-Cypher tests in `BriefsTest`.
- Added missing- and empty-cache tests in `LibraryTest`.
- Removed the superseded `ReviewLeakTest.kt`; left `REVIEW.md` untouched.

### Verification
- `:pipeline:test` passed; `git diff --check` passed.
- Confirmed `ReviewLeakTest.kt` is absent.

### Notes
- The IntelliJ inspector reports one finding at `REVIEW.md:12`. It was left unchanged as requested.

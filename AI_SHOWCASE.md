# Built with JetBrains tools

Déjà Vu was built by one person directing AI agents. Most of the code was written by Claude Code, an agent that works in a terminal. That makes one question more important than any other: *how do you know that what the agent wrote is right?*

For the forecast, the answer is the backtest and the tests: it is graded on matches it has not seen. For the code, the answer is JetBrains tools. One language carries the forecast from the backtest to the coach's screen, an IDE reads everything the agent writes, and a coverage tool shows what no test runs. Each step below has a commit or a file you can open.

```mermaid
flowchart LR
  agent["an agent<br/>writes code"] --> kotlin["Kotlin<br/>one engine, graded on the JVM,<br/>running in the browser"]
  kotlin --> idea["IntelliJ IDEA<br/>reads everything,<br/>reports as text"]
  kotlin --> kover["Kover<br/>shows what<br/>no test runs"]
  idea -- remarks --> agent
  kover -- gaps --> agent
  idea --> qodana["Qodana<br/>same profile,<br/>on GitHub"]
  qodana -- "check fails" --> agent
```

## Kotlin: the code on the screen is the code we graded

The forecast is a [Kotlin Multiplatform module](engine/src/commonMain/kotlin/dejavu/engine) without a single dependency. Gradle builds it twice:

| Target | What it does there |
|---|---|
| JVM | runs the backtest: 491 matches, 37 kinds of habits, forecasts made in calendar order |
| JavaScript | runs in the coach's browser and moves the forecast with every round |

The TypeScript side gets [typed declarations](engine/src/jsMain/kotlin/dejavu/engine) from the compiler. There is no second implementation that could drift, and [the same tests](engine/src/commonTest/kotlin/dejavu/engine) run on both targets for every push to `main`.

What that is worth showed when we taught the forecast about money. It is [one Kotlin file](engine/src/commonMain/kotlin/dejavu/engine/Budget.kt). On the JVM the backtest said whether it helps: on ecos the briefs had said 50% where 35% came true, and now they say 38%. The same file, compiled to JavaScript, moves the numbers when a coach asks for an eco. Nobody had to write it again.

## IntelliJ IDEA: a reviewer that reads everything

An agent works in a terminal and never sees the yellow lines in the editor. So we gave it the IDE. [`tools/inspect.mjs`](tools/inspect.mjs) starts IntelliJ IDEA without a window, lets it read the whole project with [our inspection profile](.idea/inspectionProfiles/Project_Default.xml), and prints what it found as plain text an agent can act on:

```
> node tools/inspect.mjs "C:/Program Files/JetBrains/IntelliJ IDEA"
VulnerableLibrariesLocal (4)
  pipeline/build.gradle.kts:14  Dependency maven:com.fasterxml.jackson.core:jackson-core:2.21.0 is vulnerable, safe version 2.21.10
  ...
KotlinUnusedImport (2)
  pipeline/src/main/kotlin/dejavu/habit/Film.kt:6  Unused import directive
```

All tests were green when it first ran. It still had 249 remarks ([what we changed](https://github.com/gyulbbe/202612_cloud9/commit/8433ea7)):

| What the IDE saw | What we did |
|---|---|
| **18 known vulnerabilities** in jackson-core, zstd-jni and kotlinx-serialization | Newer versions of all three, and Kotlin 2.4.21, which the last one needed |
| Functions, parameters and imports nobody used, left behind by earlier ideas | Deleted |
| Two kinds of English: `defence` in one file, `center` in the next (Grazie) | American English in more than 40 files, including the JSON keys and the addresses of the app |
| 85 "unused" fields in the classes we export | Right from Kotlin's side: TypeScript reads them. They live in [one file](pipeline/src/main/kotlin/dejavu/export/Dto.kt) now, which says so |
| 100 remarks about unknown words: Killjoy, trapwire, boombot | [A dictionary](.idea/dictionaries/project.xml), so the next person's IDE knows the game |

[`AGENTS.md`](AGENTS.md) makes it part of "done" for every agent that works here. The largest change since then touched 77 files and came back with 20 remarks, among them an unused import and two pointless `await`s. Today it has nothing to report.

### One loop, start to finish

1. **A question.** An agent that had never seen the app was asked to prepare for a match with it, as an assistant coach would. It stumbled over "worst site to hit before 0:35". The clock in the game runs backward, so to a coach that says the opposite of what we meant.
2. **The change.** "In the first 35 seconds", everywhere. While looking at the clock, the agent that builds found something worse: the feed closes a round seven seconds after it is won, and those seconds counted as film. The change touched [40 files](https://github.com/gyulbbe/202612_cloud9/commit/5c0b06b), and all tests were green.
3. **What the IDE says about it:**

   ```
   JSCommentMatchesSignature (2)
     web/src/brief/watch.ts:29  Parameter habits is not described in JSDoc
     web/src/brief/watch.ts:29  Parameter film is not described in JSDoc
   JSUnresolvedReference (1)
     web/tools/match-day.mjs:89  Unresolved variable selectedOptions
   3 findings
   ```

4. **The answer** is [a commit of its own](https://github.com/gyulbbe/202612_cloud9/commit/0dda53d). Then the same command again: `Nothing to report`.

These three are small. But no test looks at them, and the next reader, person or agent, takes a comment at its word.

### The bug behind the warning

The best find came from following up. After replacing the vulnerable libraries we exported all data again, to be sure the numbers had not moved. 11 of 197 files were different.

It was not the libraries. Exporting twice in a row *without* any change gave different files too, 18 of them that time. Briefs are computed on many threads, and habits with equal percentages were listed in whatever order the threads finished. No test had noticed, because every single brief was correct. Now they are sorted, and two exports are byte for byte the same ([commit](https://github.com/gyulbbe/202612_cloud9/commit/56aeb2a)).

## Kover: the code that no test had ever run

An inspection reads code. It cannot tell whether a test runs it. [Kover](https://github.com/Kotlin/kotlinx-kover), JetBrains' coverage tool for Kotlin, can. It said 72% of lines, and showed what was missing: not one test ran [`Record.kt`](pipeline/src/main/kotlin/dejavu/export/Record.kt), the code that says our locks come true 81% of the time.

How do you test a program that grades you? Give it a league in which you know the answers. [`Season.kt`](pipeline/src/test/kotlin/dejavu/Season.kt) makes one up: every Sova opens three attacks of four with the same dart, running into a Cypher's traps costs 50 points, and which site gets attacked is a roll of the dice. The whole pipeline has to [find that and nothing else](pipeline/src/test/kotlin/dejavu/export/RecordTest.kt):

| Planted | Found |
|---|---|
| A habit in 75% of rounds | "Lock". We said 75%, it happened 75% |
| Traps that cost 50 points | −50 (−55 to −45), proven |
| Traps that cost nothing | −1 (−6 to +5), not proven |
| Attacks by a roll of the dice | Does not repeat |

[Another test](pipeline/src/test/kotlin/dejavu/export/ExportTest.kt) exports that season twice and compares the files. We put the bug from above back in, and the test failed five times out of five.

The tests now run 96% of the lines of Kotlin. Most of the rest is the command line. Below 90%, [the check on GitHub](.github/workflows/check.yml) fails.

## Qodana: the same reviewer on GitHub

[Qodana](qodana.yaml) runs the Kotlin inspections from the same profile [on GitHub](.github/workflows/qodana.yml), for every push to `main` and every pull request, and fails the check at the first remark. The desk and the pull request go by one file. The linter we use there reads Kotlin only, so the TypeScript side is inspected on the desk.

## Reviewers who have never seen it

Whoever built something knows what every label is supposed to mean. So nine times an agent that knew nothing about the project went through all of it: as a judge, as a Kotlin engineer, as an assistant coach with two hours before a match, or as a fact-checker who compares every number in these texts with the data. They read and do not write. What they report goes through the loop above.

The clock was one find. Another: the brief told coaches what a hidden trap gives away "when you see it". The other side never sees it. Now [traps give no tell](https://github.com/gyulbbe/202612_cloud9/commit/5c0b06b).

## The project opens ready to run

Clone it, open the folder in IntelliJ IDEA, and these are in the run menu ([`.run`](.run)):

- **All Kotlin tests**, on the JVM. CI also runs the engine's in JavaScript
- **Pipeline study**: does knowing the player beat assuming they are average? The table behind the whole product
- **Pipeline export**
- **Engine for the browser**, **Web app**, **Web tests**
- **Match day walkthrough**: a browser does what a coach does, from the evening before to the last round

[`AGENTS.md`](AGENTS.md) tells coding agents the same things we would tell a new colleague, starting with the one rule that cannot be undone: match data never enters this repository.

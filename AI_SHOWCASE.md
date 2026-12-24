# Built with JetBrains tools

Déjà Vu was built by one person directing AI agents. That makes one question more important than any other: *how do you know that what the agent wrote is right?* This page shows the answer. Every step has a commit or a file you can open.

## Kotlin: the number on the screen is the number we graded

The forecast is a [Kotlin Multiplatform module](engine/src/commonMain/kotlin/dejavu/engine) without a single dependency. Gradle builds it twice:

| Target | What it does there |
|---|---|
| JVM | runs the backtest: 491 matches, 37 kinds of habits, forecasts made in calendar order |
| JavaScript | runs in the coach's browser and moves the forecast with every round |

The TypeScript side gets [typed declarations](engine/src/jsMain/kotlin/dejavu/engine) from the compiler. There is no second implementation that could drift, and [the same tests](engine/src/commonTest/kotlin/dejavu/engine) run on both targets on every push.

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

All tests were green when it first ran. It still had 249 remarks:

| What the IDE saw | What we did |
|---|---|
| **18 known vulnerabilities** in jackson-core, zstd-jni and kotlinx-serialization | Newer versions of all three, and Kotlin 2.4.21, which the last one needed |
| Functions, parameters and imports nobody used, left behind by earlier ideas | Deleted |
| Two kinds of English: `defence` in one file, `center` in the next (Grazie) | American English in 47 files, including the JSON keys and the addresses of the app |
| 85 "unused" fields in the classes we export | Right from Kotlin's side: TypeScript reads them. They live in [one file](pipeline/src/main/kotlin/dejavu/export/Dto.kt) now, which says so |
| 100 unknown words: Killjoy, trapwire, boombot | [A dictionary](.idea/dictionaries/project.xml), so the next person's IDE knows the game |

Today it has nothing to report.

### The bug behind the warning

The best find came from following up. After replacing the vulnerable libraries we exported all data again, to be sure the numbers had not moved. 11 of 197 files were different.

It was not the libraries. Exporting twice in a row *without* a change also gave different files. Briefs are computed on many threads, and habits with equal percentages were listed in whatever order the threads finished. No test had noticed, because every single brief was correct. Now they are sorted, and two exports are byte for byte the same ([commit](https://github.com/gyulbbe/202612_cloud9/commit/56aeb2a)).

## Qodana: the same reviewer on every push

[Qodana](qodana.yaml) runs the Kotlin inspections from the same profile [on GitHub](.github/workflows/qodana.yml) and fails the check at the first remark. What the IDE says on the desk and what the check says on the pull request cannot disagree, because it is one file.

## The project opens ready to run

Clone it, open the folder in IntelliJ IDEA, and these are in the run menu ([`.run`](.run)):

- **All Kotlin tests**
- **Pipeline study**: does knowing the player beat assuming they are average? The table behind the whole product
- **Pipeline export**
- **Engine for the browser**, **Web app**, **Web tests**
- **Match day walkthrough**: a browser does what a coach does, from the evening before to the last round

[`AGENTS.md`](AGENTS.md) tells coding agents the same things we would tell a new colleague, starting with the one rule that cannot be undone: match data never enters this repository.

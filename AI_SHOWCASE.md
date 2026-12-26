# Built with JetBrains tools

Déjà Vu was built by one person directing AI agents. Most of the code was written by Claude Code, an agent that works in a terminal. That makes one question more important than any other: *how do you know that what the agent wrote is right?*

For the forecast, the answer is the backtest and the tests: it is graded on matches it has not seen. For the code, the answer is JetBrains tools. One language carries the forecast from the backtest to the coach's screen, and an order from the film to a friend's ear. A second agent tries to prove it wrong, an IDE reads everything either of them writes, and a coverage tool shows what no test runs. Almost every step below has a commit or a file you can open. The first commit is from December 25, 2026: at the speed at which agents write, nobody can check the code by reading alone.

```mermaid
flowchart LR
  agent["Claude Code<br/>writes most<br/>of the code"] --> kotlin["Kotlin<br/>graded on the JVM,<br/>runs in the browser<br/>and in the editor"]
  kotlin --> junie["Junie<br/>another maker's agent<br/>tries to prove it wrong,<br/>and builds the plugin"]
  kotlin --> idea["IntelliJ IDEA<br/>reads everything,<br/>reports as text"]
  kotlin --> kover["Kover<br/>shows what<br/>no test runs"]
  junie -- "findings and code" --> agent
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

## One module in four places: what a person can do

The second module is [`rehearsal`](rehearsal/src/commonMain/kotlin/dejavu/rehearsal). It knows what a person can do with a voice in one ear: how fast they run, how long they need to understand an order, how much they can remember before the round starts. It has no dependencies either, and it works in four places:

| Where | What it does there |
|---|---|
| JVM | makes orders for five people out of a round from film, and checks every one: 120,615 seats, and no order during a round that a person could not follow |
| JavaScript | speaks them on five phones, each at its second, and tells a coach who writes a round in the browser what nobody could do |
| IntelliJ IDEA | underlines the same, while somebody writes a round in Kotlin |
| [A test](pipeline/src/test/kotlin/dejavu/rehearse/ByHandTest.kt) | keeps a round that nobody could play off the website |

For film does not have everything. Somebody sees a round on a stream and wants friends to play it tonight. So a coach can [write a round in the browser](https://gyulbbe.github.io/202612_cloud9/#/write), and whoever writes code can write it as [a few lines of Kotlin](rounds/src/main/kotlin/dejavu/rounds/HavenDefense.kt), by the clock of the game:

![IntelliJ IDEA with a round in it. A walk is underlined in red: "Too far: 71 meters in 2 seconds. A person needs about 15." On the right, the page on which a friend hears "Go to C Garage"](docs/images/plugin.webp)

Sova would have to run from C Link to A Long in two seconds, so the line is red. Viper's seat is fine. A click on the icon beside it, and the voice says what the friend will hear.

Our [plugin](plugin) does not have a single rule of its own. It reads the round out of Kotlin's syntax tree, hands it to `rehearsal`, and [shows the answer](plugin/src/main/kotlin/dejavu/plugin/Remarks.kt). So there is one set of rules, in the editor, in the browser and in the tests. Only walls make a difference: the editor does not know them, and the website measures every walk around them.

Junie built it, in [three sessions that knew nothing of each other](docs/junie/6-a-plugin-for-rounds.md). The first version worked, but was hard to follow. For the second we allowed 250 lines and got them, some with several statements in one. That was our mistake. The third brief had no limit, but said who would open the code: "people who have never written a plugin and want to see how little it takes when the rules live in a library". They find eight short files. JetBrains' plugin verifier has no remark about them, in IntelliJ IDEA 2026.1 or in 2026.3.

## Junie: the same numbers from an agent that never saw the code

One engine has one weakness: there is nothing to compare it with. And whoever wrote it is a poor judge of it. So we brought in a second agent, by another maker and on another model: [Junie](https://junie.jetbrains.com/), JetBrains' coding agent, running on OpenAI's GPT-6 Luna. It got a folder with [our methodology](docs/METHODOLOGY.md), a made-up league of 160 matches, and one order: write the forecast again, without looking for our code.

Three minutes later there was a Python program. It learned from the first 64 matches and forecast the rest. All 2,295 forecasts were the same as ours, to 12 digits.

That was too good to stop there. One league can be lucky, and so can one session. So [our test](pipeline/src/test/kotlin/dejavu/habit/RebuildTest.kt) got 40 more leagues that Junie never saw, with other players, more maps and rarer abilities. And [`tools/rebuild.mjs`](tools/rebuild.mjs) gives the same brief to several sessions that know nothing of each other.

Now that first program was off in 4 of 41 leagues, and another one in 16. The engine did what we had meant. It was our page that could be misread:

| We had written | A program took it for |
|---|---|
| "…if it has at least 150 pairs of a player and a match" | only pairs with enough film for a forecast |
| "…over all players, matches and spots" | even those with too little film |
| "…fewer than 80 rounds there, or the player fewer than 8" | 8 on all maps together |
| "The steps are 1, 2, 4 …" | steps to add and subtract, in a search that found no end |

No test of the code would have told us. So we rewrote the page, not the programs, and asked new sessions. It took [31 sessions and eight versions of the page](docs/junie/5-from-the-text-alone.md). This is the last round:

```
> node tools/rebuild.mjs 5
…/rebuild-BJlRrq: 88,735 of 88,735 forecasts are the same, in 41 of 41 leagues
…/rebuild-ZULnEx: 88,735 of 88,735 forecasts are the same, in 41 of 41 leagues
…/rebuild-nJm03C: 88,735 of 88,735 forecasts are the same, in 41 of 41 leagues
…/rebuild-6q7cxL: 88,735 of 88,735 forecasts are the same, in 41 of 41 leagues
…/rebuild-JNtNcy: 0 of 88,735 forecasts are the same, in 0 of 41 leagues
```

The fifth had read the whole season before it made its first forecast. It saw the future, against the first rule on the page, and the comparison gave it away.

So the engine now has what it lacked: programs that share nothing with it but a page of text, and come to the same numbers. And the page is tested like code. On every push to `main`, the engine has to agree with [the shortest of the four](pipeline/src/test/resources/rebuild/forecast.py) in all 41 leagues.

Besides that and the plugin, Junie had four more jobs, each in a clone without match data:

| The job | What came of it |
|---|---|
| "Check what has to hold for any film" | [Eight properties](engine/src/commonTest/kotlin/dejavu/engine/HabitPropertiesTest.kt), 2,000 random cases each, on the JVM and in JavaScript. Seven held. In the eighth, the mean of a nearly certain forecast was off by 0.00002 rounds. Junie [repaired the engine](https://github.com/gyulbbe/202612_cloud9/commit/086f4d2). It is shorter now, and all 189 files we export stayed the same |
| "Prove the numbers wrong" | No forecast was. One promise was: we had written that a brief never depends on what happened in its match. But it does know who plays. Now [the text says so](docs/METHODOLOGY.md#5-how-it-was-graded), and [two more tests](https://github.com/gyulbbe/202612_cloud9/commit/efa1b62) check that nothing else gets through |
| "Prove the screen wrong" | There was no way to follow overtime, a broken link broke the page, and a round opened for one match stayed open in the next. [All three are repaired](https://github.com/gyulbbe/202612_cloud9/commit/9f6793a) |
| "One button for the whole brief" | ["Print all"](https://github.com/gyulbbe/202612_cloud9/commit/86f7bba). We compared its 93 sheets with single prints and found [two old bugs of our own](https://github.com/gyulbbe/202612_cloud9/commit/ea3ca3d): the colored bars were missing on paper, and in the first two seconds "Print" gave the film instead of the forecast |

It goes both ways. When we played a match with Junie's overtime, round 13 had no button for "none of these" ([repaired](https://github.com/gyulbbe/202612_cloud9/commit/729f3fb)). Neither agent has the last word on its own work.

[Every brief and every answer we got, word for word](docs/junie/README.md).

## JetBrains Air: the update that broke our plugin

[Air](https://www.jetbrains.com/air/) runs agents inside the IDE. It is part of IntelliJ IDEA 2026.3, so on December 26 we updated the IDE to try it. The first job came with the update: our own plugin no longer built. Since 2026.2, [the browser inside the IDE](https://plugins.jetbrains.com/docs/intellij/embedded-browser-jcef.html) is a plugin of its own. Whoever had followed our README with a new IDE would have got an error. And the new inspections had 15 remarks about code that had none the day before.

So that is what we gave to Junie in Air. The brief lay in the folder, and the request was one sentence. After 6 minutes and 57 seconds the answer stood in the editor, above a list of the six files that had changed:

| The job | What came of it |
|---|---|
| "Make the plugin build with both versions" | The build looks at the version of the IDE and asks for the browser only where it is a plugin |
| "An inspection is a reader, not a boss" | Three remarks were worth a change. Twelve were not, and two of those were wrong: they wanted `val` for variables that do change. Junie looked, left them alone, and turned that rule off |

Then the usual loop. Claude Code read every line and found that the version would not be found on a Mac, where that file is inside the app. It is [repaired](https://github.com/gyulbbe/202612_cloud9/commit/a717370).

This is the only job that ran in Air. All others ran in a terminal. [The brief, the answer and a picture of the session](docs/junie/7-in-air-ready-for-2026-3.md).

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

[`AGENTS.md`](AGENTS.md) makes it part of "done" for every agent that works here. The largest change since then touched 77 files ([one half](https://github.com/gyulbbe/202612_cloud9/commit/248b048), [the other](https://github.com/gyulbbe/202612_cloud9/commit/f6b4e54)) and came back with 20 remarks, among them an unused import and two pointless `await`s. Today it has nothing to report.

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

It was not the libraries. Exporting twice in a row *without* any change gave different files too, 18 of them that time. Briefs are computed on many threads, and habits with equal percentages were listed in whatever order the threads finished. No test had noticed, because every single brief was correct. Now they are sorted ([commit](https://github.com/gyulbbe/202612_cloud9/commit/56aeb2a)).

We kept comparing, and found another one. Two setups of a Killjoy, equally likely, had changed places in 2 of 194 files. This time it was not the threads: a table listed its entries by their hash codes, and the hash of an enum is another one in every run of the JVM. Now it keeps the order of the film ([commit](https://github.com/gyulbbe/202612_cloud9/commit/880134c)), and four exports with four kinds of hash codes are byte for byte the same.

## Kover: the code that no test had ever run

An inspection reads code. It cannot tell whether a test runs it. [Kover](https://github.com/Kotlin/kotlinx-kover), JetBrains' coverage tool for Kotlin, can. It said 72% of lines, and showed what was missing: not one test ran [`Record.kt`](pipeline/src/main/kotlin/dejavu/export/Record.kt), the code that says our locks come true 82% of the time.

How do you test a program that grades you? Give it a league in which you know the answers. [`Season.kt`](pipeline/src/test/kotlin/dejavu/Season.kt) makes one up: every Sova opens three attacks of four with the same dart, running into a Cypher's traps costs 50 points, and which site gets attacked is a roll of the dice. The whole pipeline has to [find that and nothing else](pipeline/src/test/kotlin/dejavu/export/RecordTest.kt):

| Planted | Found |
|---|---|
| A habit in 75% of rounds | "Lock". We said 75%, it happened 75% |
| Traps that cost 50 points | −50 (−55 to −45), proven |
| Traps that cost nothing | −1 (−6 to +5), not proven |
| Attacks by a roll of the dice | Does not repeat |

[Another test](pipeline/src/test/kotlin/dejavu/export/ExportTest.kt) exports that season twice and compares the files. We put the bug with the threads back in, and the test failed five times out of five. The one with the hash codes only shows from one run to the next, so [a test of its own](pipeline/src/test/kotlin/dejavu/habit/FamiliesTest.kt) looks at the order.

The tests now run 96% of the lines of Kotlin. Most of the rest is the command line. Below 90%, [the check on GitHub](.github/workflows/check.yml) fails.

## Qodana: the same reviewer on GitHub

[Qodana](qodana.yaml) runs the Kotlin inspections from the same profile [on GitHub](.github/workflows/qodana.yml), for every push to `main` and every pull request, and fails the check at the first remark. The desk and the pull request go by one file. The linter we use there reads Kotlin only, so the TypeScript side is inspected on the desk.

## Reviewers who have never seen it

Whoever built something knows what every label is supposed to mean. So ten times an agent that knew nothing about the project went through it: as a judge, as a Kotlin engineer, as an assistant coach with two hours before a match, or as a fact-checker who compares every number in these texts with the data. They read and do not write. What they report goes through the loop above.

The clock was one find. Another: the brief told coaches what a hidden trap gives away "when you see it". The other side never sees it. Now [traps give no tell](https://github.com/gyulbbe/202612_cloud9/commit/5c0b06b). And the last one: the code that draws our [floor plans](pipeline/src/main/kotlin/dejavu/maps/Footprint.kt) used a class from a package that is built on top of it, against the order in [`AGENTS.md`](AGENTS.md) ([repaired](https://github.com/gyulbbe/202612_cloud9/commit/05f4039)). No test and no inspection had minded.

## The project opens ready to run

Clone it, open the folder in IntelliJ IDEA, and these are in the run menu ([`.run`](.run)):

- **All Kotlin tests**, on the JVM. CI also runs those of the forecast and of the orders in JavaScript
- **Pipeline study**: does knowing the player beat assuming they are average? The table behind the whole product
- **Pipeline export**
- **Kotlin for the browser**, **Web app**, **Web tests**
- **Match day walkthrough**: a browser does what a coach does, from the evening before to the last round
- **An evening with five phones**: five browsers play a round, on time and in the right words

[`AGENTS.md`](AGENTS.md) tells coding agents the same things we would tell a new colleague, starting with the one rule that cannot be undone: match data never enters this repository.

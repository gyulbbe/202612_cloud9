# A plugin for rounds that somebody writes

Junie built [`plugin/`](../../plugin) in three sessions that knew nothing of each other. The second and the third got the code of the one before and our remarks. Claude Code wrote the briefs and read every line. At the end it replaced a test that could never fail, wrote one more, for the sentence about 71 meters, and rewrote the README and the description of the plugin. [Back to all jobs](README.md)

## Round 1: the brief

##### An IntelliJ plugin for rounds that somebody writes

An analyst sees a round on a VOD and wants friends to play it tonight. They write it down in a few lines of Kotlin, by the clock of the game:

```kotlin
val garage = defense("haven") {
    seat("viper") {
        setUp("toxic-screen", "B Site")
        start("C Link")
        walk("1:33", "C Garage")
        use("1:18", "snake-bite")
    }
}
```

`rounds/` has two such files. The module `rehearsal` already knows everything about them: `Script` is a round, `Casting.flaws` says what nobody could do and in which line, `Script.text` is the round as it goes into an address of our website, and the website plays it. Bring this into the editor. The plugin is a thin layer: it reads the file, asks `rehearsal`, and shows the answer.

###### What it does

1. **Red underlines, while somebody types.** Each flaw goes under its line with `problem.words` as the message. For a name that nobody knows, only the text in quotes is underlined, and if the problem has `meant`, a quick fix puts that in. A time for which `Clock.second` has no answer gets `Clock.never`, and an unknown map gets a sentence of the same kind.
2. **A run icon in the gutter.** Next to `seat("viper")` it opens a tool window on the right with the page on which that friend will hear their orders. The voice starts by itself. Next to `defense("haven")` or `attack("haven")` it opens the page with a code for every friend.
   - A seat: `<site>#/seat/~<script.only(agent).text>/<agent>?now=<n>`, where n goes up with every click, so that a second click starts the voice again. All of them: `<site>#/rehearse/~<script.text>`.
   - `<site>` is the registry key `dejavu.site`, by default `https://gyulbbe.github.io/202612_cloud9/`.
   - The tool window shows up with the first click, not before. Without JCEF, the page opens in the browser, and without `?now=`, because a browser does not let a page speak before somebody has touched it.
3. **Completion.** Inside the quotes: maps, the places of this map, and the abilities that the voice can say (`Voice().abilities`).

###### How it reads

- From the syntax tree only. Nothing is resolved, because that has to work while the project is still being indexed. A file counts when it imports from `dejavu.rehearsal`.
- When unsure, say nothing. A seat in which something is not a plain call with plain texts, such as a variable, a loop, a template or a function of their own, gets no underline and no icon. Arguments may have names.
- The places come from `pipeline/src/main/resources/maps.json`, copied into the plugin when it is built: `Place(label, Spot(x, y))`. The plugin knows no walls, so it gives `Casting` no floor.

###### The build

`plugin/` is a Gradle build of its own, so that nobody has to download an IDE to build the website: `./gradlew -p plugin test`. It takes `rehearsal` from the build around it (`includeBuild("..")` with a substitution) and the versions from `gradle/libs.versions.toml`.

- IntelliJ Platform Gradle Plugin 2.20.1. With the property `ideaHome` it builds against that installation (`local(...)`), without it against `intellijIdea("2026.1.3")`. Java 21, since build 261, no upper limit.
- The IDE brings Kotlin's standard library (2.3.20). Neither ours nor the one that `rehearsal` depends on may end up in the plugin.
- `plugin.xml` depends on `org.jetbrains.kotlin` and `com.intellij.modules.jcef` and declares that it works in K2 mode: `<supportsKotlinPluginMode supportsK2="true"/>` in the namespace `org.jetbrains.kotlin`.
- Tests extend `BasePlatformTestCase`, with `TestFrameworkType.Platform` and `junit:junit:4.13.2`.

###### Rules

Follow AGENTS.md. No rule about walking, speaking, clocks or places is written a second time: if `rehearsal` lacks something, say so in your answer and do not work around it. Change nothing outside `plugin/`. Few, short files in the package `dejavu.plugin`. A comment says why, never what. Short, plain American English. Do not commit.

###### Done when

- `./gradlew -p plugin test -PideaHome="C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"` passes. (That folder holds IntelliJ IDEA 2026.1.3.) There is a test for each of the three jobs, for "when unsure, say nothing", and one that opens both files of `rounds/` and finds nothing to underline.
- `./gradlew -p plugin verifyPlugin` with the same property finds no problem with that IDE.
- `plugin/README.md` says in ten lines what it does, how to build it and how to install it from disk.

## Round 1: no answer

There is none. The code was finished and its tests passed. Then `verifyPlugin` began to load three more IDEs, 4.7 GB, because neither our brief nor the build had said which one to check. We stopped it there, kept the code and wrote down what we had found in it.

## Round 2: the brief

##### The plugin for rounds, second round

`plugin/` holds the first version, written by a session of yours that you know nothing about. Its brief is at the end of this page and still holds. The tests pass, and the red underlines, the icons and the completion work. We tried it out and read every line. Three things are missing, and the code is twice as long as it has to be. Others will read it to see how little a plugin needs when the rules live in a library, so please go over it once more.

###### What somebody notices who uses it

1. Nothing happens for `defense("heven")`. `rehearsal` can say it now: `Script.noSuchMap(maps)` has the `words` and the `meant` of the other names. Underline the text in quotes, with the same quick fix.
2. For `use("0:99", "snake-bite")` the whole line is red. Only the text in quotes should be.
3. The tool window has no icon, and "Rehearse everyone" does not say what happens. The tooltips are "Play as viper" for a seat and "Show everybody's codes" for a round.
4. The quick fix has no preview. As a `PsiUpdateModCommandAction` it gets one, and becomes shorter.
5. `verifyPlugin` loaded three other IDEs, 4.7 GB, and unpacked them to 13 GB, because the build does not say which one to check. We stopped it there. With `ideaHome` it should check that installation, without it the one that it builds against, and never load another.

###### What somebody notices who reads it

6. `maps.json` is read with two regular expressions. The IDE brings Gson.
7. `RoundSyntax.kt` has 282 lines for one job: turn calls with plain texts into a `Script`, and remember which text stood where. The names of the parameters are written down twice, arguments are matched to them in two ways (`parameter` and `bind`), and there are two walks up to the round around a call. `enclosingRound`, `Bound.strings` and `Bound.lambda` are used by nobody, and `SourceLine.line` and `ParsedSeat.part` are never null. One table of the functions with their parameters, and one function that reads a call by it, should do for everything, completion included.
8. Whole package names stand in the middle of the code, the imports have no order, files do not end with a line break, and the address of the website is in two places (`plugin.xml` is enough).
9. The tests ask the parser about its insides. They should say what somebody sees: which words are red and why, where the icons are and which address they open, what completion offers. A list of cases in one test is better than one test per case. In a light project nothing resolves, so leave out what Kotlin itself has to say.
10. `compileOnly("org.jetbrains.kotlin:kotlin-stdlib:2.3.20")`: when we tried it, the build did not need it, because the IDE brings one. If it does need it, a comment should say why.
11. The README: commands as elsewhere in this repository (`./gradlew`), and "rounds" instead of "scripts" and "DSL".

###### Done when

- Tests and `verifyPlugin` pass with `-PideaHome="C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"`, and nothing was loaded but the verifier itself.
- `src/main/kotlin` has at most 250 lines in all, without lines longer than 160 characters.
- Your answer says what you changed, what you left as it was and why, and what `rehearsal` still lacks.

---

*Here the brief of round 1 followed once more, word for word.*

## Round 2: Junie's answer

Refactored the plugin into a thin syntax-only layer over `rehearsal`, with map-name diagnostics, quote-only ranges, preview-capable fixes, completion, and descriptive gutter actions. All changes stayed in `plugin/`.

### Changes
- Centralized function parameters and call reading for parsing and completion; replaced map regexes with Gson and removed unused parser helpers.
- Added `Script.noSuchMap` suggestions, exact clock ranges, gutter tooltips/icon, registry-backed site URL, and ASCII plugin descriptor name for verifier compatibility.
- Reworked user-facing tests and kept production Kotlin at 250 lines, with no lines over 160 characters; README is ten lines.

### Verification
- `gradlew.bat -p plugin test -PideaHome=...` passed all five tests.
- `gradlew.bat -p plugin verifyPlugin -PideaHome=...` passed against the supplied local IntelliJ installation; no other IDE target was configured.

### Notes
- Left `rehearsal` and all files outside `plugin/` unchanged: it already supplies `Script.noSuchMap`; the plugin intentionally passes no `Floor`, so wall-aware paths remain unavailable in this flow. The verifier still reports non-blocking deprecated/experimental API notices.

## Round 3: the brief

##### The plugin for rounds, third round

`plugin/` holds the second version, written by a session of yours that you know nothing about. It does everything we asked for, and its tests pass. This round changes nothing that somebody who uses it would notice. It is about whoever opens the code: people who have never written a plugin and want to see how little it takes when the rules live in a library.

They would give up on the first screen of `RoundSyntax.kt`. That is our fault. We had asked for at most 250 lines, and got several statements in one line, variables of one letter and star imports. **There is no limit on lines any more.** Take the space that Kotlin's official style takes.

###### The shape we have in mind

One file for one thing, each short enough to read without scrolling much:

- **`WrittenRound.kt`: from the syntax tree to a `Script`.** Four small classes.
  - `Word`: a text in quotes, the element it stands in, and the range between the quotes. A string has a `Word` only if it is one plain piece of text (`entries.singleOrNull() as? KtLiteralStringTemplateEntry`). That covers raw strings, templates and escapes in one line, so nobody has to look at quotes and dollar signs.
  - `Call`: a call of one of our functions, and its arguments by the names of the parameters. It needs one table, `"walk" to listOf("clock", "place")` and so on. An argument with a name has that name, any other has the one at its place in the list. That is all. **Do not check whether a call is complete or has too much:** Kotlin itself underlines a missing, a doubled and an unknown argument, and a plugin that does it again only gets longer.
  - `WrittenSeat` and `WrittenRound`: the calls inside the braces. All four lines of a seat mean the same thing, so there is nothing to tell apart: `Script.Line(call["clock"]?.let(Clock::second), call["place"], call["ability"])`.
  - Whatever is not written that plainly has no `WrittenSeat`, and so gets no underline and no icon.
- **`Remarks.kt`: what is wrong, and where.** A `Remark` has a range, the words, and the word that was probably meant. First the map: if nobody knows it, there is nothing else to say. Then the times: a seat with a time that the clock never shows gets that remark and no other until it is right. Then `Casting.flaws`: `NoSuchPlace` belongs to the place, `NoSuchAbility` to the ability, everything else to the whole line, or to the seat if it has no line.
- **`Callouts.kt`** (or a better name): `maps.json` as a map from the name to its places.
- **One file for each thing somebody sees:** the underlines with the quick fix, the icons, the completion, the page. Completion asks `Call` for the name of the parameter that the caret is in.

If you find something simpler, do that and say so.

###### One thing in the build

`verifyPlugin` says "Compatible. 4 usages of deprecated API. 6 usages of experimental API". Nobody wrote those ten: for every method that `ToolWindowFactory` already has, the compiler puts another one into our class. With `jvmDefault = JvmDefaultMode.NO_COMPATIBILITY` in the compiler options it should not. The verdict has to be "Compatible" and nothing more.

###### How it should look

- Kotlin's official style. One statement in a line, no semicolons, a blank line between functions and classes, line breaks where IntelliJ would put them, at most 140 characters.
- Imports one by one, in order. The star is fine for `dejavu.rehearsal`. No type aliases to make a line shorter.
- Names are words. No `p`, `a`, `c`, `it` inside `it`, no `flaw.problem` tested for the same two types three times.
- No function longer than a screen half full. No nested `when`, no `let` inside `let`.
- A sentence of KDoc on every class says why it is there. Nothing says what the next line does.
- In the tests, one list for each case: what is red and why (`"heven" to "Nobody knows a map …"`), compared as a whole. `startsWith` on six kinds of sentences is a sign that a test does not know what it wants to see. Every test opens a round the way somebody would type it, on several lines.
- The README may have more than ten lines if that makes it clearer. It starts with what somebody can do with the plugin, not with how it is built, and says in one sentence that the voice is only for private games.

###### Done when

- Tests and `verifyPlugin` pass with `-PideaHome="C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"`, and nothing was loaded but what the build already has.
- Everything from the brief of the first round, at the end of this page, still holds.
- You have read each file once more from top to bottom as somebody who sees it for the first time, and changed what made you stop.
- Your answer says what you changed, what you left out of our shape and why, and what `rehearsal` still lacks.

---

*Here the brief of round 1 followed once more, word for word.*

## Round 3: Junie's answer

Refactored the plugin into readable syntax, diagnostics, and editor-feature files without changing its user-facing behavior.

### Changes
- Extracted `Word`, `Call`, `WrittenSeat`, and `WrittenRound`; added ordered map, clock, and casting remarks with exact quick fixes.
- Separated completion, gutter actions, page handling, and callouts; expanded exact diagnostic tests and documented build/install steps.
- Set `JvmDefaultMode.NO_COMPATIBILITY` and ignored the generated `.intellijPlatform` cache; changes are confined to `plugin/`.

### Verification
- `gradlew.bat -p plugin test -PideaHome=...` passed, including unsupported syntax, raw/escaped literals, and both `rounds/` files.
- `verifyPlugin` passed; the generated verdict is exactly `Compatible`.

### Notes
- Kept `RoundSyntax.kt` for shared import and syntax-tree helpers instead of duplicating them.
- `rehearsal` supports floor-aware routes, but the plugin has no map floor geometry to provide, so its `Casting` uses straight-line walks.

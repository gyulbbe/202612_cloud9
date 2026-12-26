# In Air: ready for IntelliJ IDEA 2026.3

The first six jobs ran in a terminal. This one ran in JetBrains Air, inside IntelliJ IDEA 2026.3. Claude Code wrote the brief and put it into a clone without match data. The person who directs this project opened that folder in the IDE, chose Junie in Air and sent one sentence. Junie took 6 minutes and 57 seconds, and Claude Code read the result and [repaired one line for the Mac](https://github.com/gyulbbe/202612_cloud9/commit/a717370). [Back to all jobs](README.md)

![The session in Air. The request is "Read BRIEF.md in this folder and do what it says." Below it are Junie's answer and the six files that it changed](../images/air.webp)

The IDE speaks Korean here. "작업 시간" is the time it took, and the box at the bottom says that six files have changed since the last turn.

## The brief

##### Ready for IntelliJ IDEA 2026.3

Read `AGENTS.md` first. This folder is a copy of our public repository, without match data. Stay in it.

We built this project with IntelliJ IDEA 2026.1. Today the IDE was updated to 2026.3, and two things no longer hold.

###### 1. The plugin does not build

`plugin/` is our own plugin. Whoever has the new IDE and follows `plugin/README.md` gets this:

```
RoundPage.kt:14:24 Unresolved reference 'jcef'.
RoundPage.kt:45:28 Unresolved reference 'JBCefApp'.
```

Find out what changed between the two versions, and make the plugin build with both:

- with `ideaHome`, against the IDE in that folder, whether it is 2026.1 or 2026.3
- without it, against 2026.1.3 as before. That is what GitHub does. You cannot try it here, because it would load an IDE of 1.5 GB. So tell us how you made sure.

Only the build has to change, not what the plugin does. A comment should say why the build makes a difference between the two. `plugin/README.md` says that `ideaHome` is an IntelliJ IDEA 2026.1. Put that right.

###### 2. New inspections, 15 remarks

`AGENTS.md` says that `tools/inspect.mjs` has nothing to report. With the new IDE it has:

```
CollectionConcatenationToBuildCollection (11): Collection concatenation can be converted to collection builder
  pipeline/src/main/kotlin/dejavu/habit/Study.kt:147
  pipeline/src/main/kotlin/dejavu/answer/Hunches.kt:26
  pipeline/src/test/kotlin/dejavu/habit/SpotsTest.kt:33
  pipeline/src/test/kotlin/dejavu/rehearse/WordsTest.kt:15
  rehearsal/src/commonMain/kotlin/dejavu/rehearsal/Check.kt:63
  rehearsal/src/commonMain/kotlin/dejavu/rehearsal/Voice.kt:56
  rehearsal/src/commonMain/kotlin/dejavu/rehearsal/Voice.kt:83
  rehearsal/src/commonMain/kotlin/dejavu/rehearsal/Floor.kt:99
  rehearsal/src/commonMain/kotlin/dejavu/rehearsal/Floor.kt:104
  rehearsal/src/commonTest/kotlin/dejavu/rehearsal/VoiceTest.kt:119
  rehearsal/src/commonTest/kotlin/dejavu/rehearsal/ScriptTest.kt:46
CanBeVal (2): Variable is never modified, so it can be declared using 'val'
  pipeline/src/main/kotlin/dejavu/habit/Family.kt:16
  pipeline/src/main/kotlin/dejavu/answer/Advice.kt:24
GrazieInspection (1): The standard spelling is 'GitHub Action'
  web/tools/publish.mjs:2
YAMLSchemaValidation (1): Missing required property 'version' = 1.0
  .github/workflows/qodana.yml:1
```

An inspection is a reader, not a boss. Look at each place and decide: change the code where it gets better, and where a remark is wrong or would make the code worse, leave the code alone and say why. A rule that does not suit us can be turned off in `.idea/inspectionProfiles/Project_Default.xml`. No number that the program computes may change. You do not have to run the inspections again. We do that.

###### Rules

Few changes, Kotlin's official style, short and plain American English. Do not commit.

###### Done when

Both of these pass (JDK 25 is in `C:/app/java/jdk-25.0.1`, if `JAVA_HOME` is not set):

```sh
./gradlew :rehearsal:jvmTest :pipeline:test
./gradlew -p plugin test -PideaHome="C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"
```

That folder holds IntelliJ IDEA 2026.3.2, whatever its name says. Never run the second command without `ideaHome`.

Then answer in a few sentences: what you changed, what you decided about the 15 remarks and why, and what you are not sure about.

## Junie's answer

Updated the plugin build for IntelliJ’s JCEF packaging change and addressed the inspection remarks without changing calculated results.

### Changes

- `plugin/build.gradle.kts` reads the local IDE build number and adds the JCEF bundled plugin only for build 262+; the no-property fallback remains IntelliJ IDEA 2026.1.3. Updated `plugin/README.md` to document this. JCEF moved from the platform to a bundled plugin starting in 2026.2.
- Of the 11 collection-concatenation remarks, converted only `Study.neighbors` to `buildList`, keeping strength, spread, then half-life order. Kept the other 10 in `Hunches`, `SpotsTest`, `WordsTest`, `Check`, `Voice`, `Floor`, `VoiceTest`, and `ScriptTest` because their concise, ordered composition is clearer than builder syntax; disabled that suggestion in the inspection profile.
- The two `CanBeVal` remarks conflict with actual mutations (`Family.bits` changes in its loop; `Advice.rounds` increments), so the code stays mutable and that inspection is disabled. Corrected “GitHub Action” and attached the GitHub workflow schema instead of adding an unrelated `version` property.

### Verification

- `:rehearsal:jvmTest` and `:pipeline:test` passed with JDK 25; `git diff --check` passed.
- Plugin `test` passed against local build `IU-263.9005.84`, including a fresh rerun of all 17 tasks.

### Notes

- I did not run without `ideaHome`, since that path downloads the large default IDE; the build still selects 2026.1.3 and the JCEF condition excludes build 261. I could not test against a local 2026.1 installation, so that local branch is verified by the build condition rather than a second IDE run.

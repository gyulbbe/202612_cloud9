# What Junie was asked, and what it answered

Most of Déjà Vu was written by Claude Code. Whoever writes something is a poor judge of it, and that goes for agents too. So on the finished app we put a second agent to work: [Junie](https://junie.jetbrains.com/), JetBrains' coding agent. The first six jobs ran on Junie Lite, which is OpenAI's GPT-6 Luna, a model by another company than the one that wrote the code.

| Job | What came of it |
|---|---|
| [1. What has to hold for any film](1-what-has-to-hold.md) | Eight properties with 2,000 random cases each. Seven held. The eighth found a mean that was off by a hair, and Junie repaired the engine. |
| [2. The whole brief on paper](2-print-all.md) | The button "Print all". Comparing its 93 sheets with single prints brought up two old bugs in ours. |
| [3. Prove the numbers wrong](3-prove-the-numbers-wrong.md) | No forecast was wrong. One of our promises was: a brief does know who plays in its match. |
| [4. Prove the screen wrong](4-prove-the-screen-wrong.md) | Three findings: no way to follow overtime, a broken link that broke the page, a round of another match that stayed open. |
| [5. Write the forecast a second time, from the text alone](5-from-the-text-alone.md) | The same 88,735 forecasts as ours, from programs that share nothing with our code but a page of text. Where a program was off, we looked for the sentence it had stumbled over and wrote it again. It took [31 sessions](5b-the-other-sessions.md) and eight versions of the page. |
| [6. A plugin for rounds that somebody writes](6-a-plugin-for-rounds.md) | The only job that was not about something we had. [The plugin](../../plugin) brings one of our Kotlin modules into IntelliJ IDEA. It took three sessions, and two of the reasons were our own briefs. |
| [7. Ready for IntelliJ IDEA 2026.3](7-in-air-ready-for-2026-3.md) | The only job in JetBrains Air. After an update of the IDE our plugin no longer built. Now it builds with the old version and the new one. |

How it went:

- Each job had a clone of its own **without match data**, because the license forbids passing it on. The fifth had only a folder with the text and a made-up league. Junie ran from the command line (`junie --output-format=json`) and answered the first briefs in 3 to 13 minutes, jobs side by side. The seventh ran in Air, inside the IDE.
- Claude Code wrote the briefs and read every line that came back. Nothing was published before the tests, the inspections of IntelliJ IDEA and a run with the real data had passed. After the engine was repaired, all 189 files of the demo came out byte for byte the same.
- The commits with Junie's code carry its name.

The pages hold briefs, answers and reports as they were written, mistakes included.

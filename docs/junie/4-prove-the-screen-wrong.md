# Prove the screen wrong

Junie reviewed the web app and repaired what it had found ([`9f6793a`](https://github.com/gyulbbe/202612_cloud9/commit/9f6793a)). Claude Code corrected how overtime starts ([`729f3fb`](https://github.com/gyulbbe/202612_cloud9/commit/729f3fb)). [Back to all jobs](README.md)

## Round 1: the brief

### Prove the screen wrong

Review the TypeScript and React code in `web/src` with the eyes of somebody who wants to catch the screen saying something that is not so. Start with AGENTS.md, which says how the app is meant to speak, and with `web/src/data/types.ts`, which says what the data means. The code was written by another AI agent, so take no comment at its word.

Look for, in this order:

1. A number, word or mark on the screen that does not say what the data says. For example: a percentage that contradicts the word next to it, a count that leaves something out or counts it twice, a sentence that is wrong when a number is 0 or 1, or a headline that promises more than the list below it.
2. State that survives where it should not: another map, side, match or team is chosen and something of the last one is still there. Or the other way round, something a coach tapped in during a match is lost.
3. The address: a view that cannot be linked to, or a link by hand (`web/src/data/view.ts`) with nonsense in it that breaks the page or shows something wrong.
4. Edges: a side with no rounds, overtime, a player without film, a team with six players, a habit that never got its chance, two habits in the same place.

Report only what you can show with a concrete input and the wrong thing it gives. If you can, prove it with a small test in vitest that fails (`web/src/test/made-up.ts` makes up briefs), run it, and include it in the report. No style remarks: IntelliJ IDEA already reads this code. If you find nothing in one of the four points, say so and say what you checked.

Do not change any existing file. Do not commit. You have no match data and need none.

Write the report to `REVIEW-WEB.md` in the root of the project. For every finding: the file and line, the input, what comes out, what should come out, and how sure you are.

## Round 1: Junie's answer

Completed the web screen review without using match data. Added the requested report and a focused Vitest reproducer; no existing files were modified.

### Changes
- Added `REVIEW-WEB.md` with findings for malformed addresses, tracker state carried across team selection, and missing overtime tracking.
- Added `web/src/data/view-malformed.test.ts` to reproduce unsafe URL decoding.
- Recorded no demonstrated number/word mismatch in the examined display paths.

### Verification
- Ran `npm --prefix web test -- src/data/view-malformed.test.ts`; it failed with `URIError: URI malformed` at `view.ts:23`, as expected.
- `git status --short` shows only the two new files.

### Notes
- The test remains intentionally failing to preserve the requested reproducer; no existing files were changed and no commit was made.

## Junie's report

No match data was used. The only test input is a malformed URL string and made-up UI state.

### 1. Numbers and words

No concrete mismatch found in the examined brief headlines, counts, film totals, and proof-page summaries (`web/src/brief/BriefPage.tsx`, `Header.tsx`, `HabitList.tsx`, `FilmPanel.tsx`; `web/src/proof/ProofPage.tsx`, `Matches.tsx`, `Briefs.tsx`). Their visible values appeared to follow the meanings declared in `web/src/data/types.ts`.

### 2. State across choices

#### The selected tracker round carries to a different upcoming team

- **File/lines:** `web/src/brief/BriefPage.tsx:211-213`; `web/src/brief/Tracker.tsx:26-27, 47-50`.
- **Input:** On the upcoming brief for team A on Haven/defense, select tracker round 6, then use the match selector to choose team B, whose upcoming brief also has a Haven/defense tracker.
- **What comes out:** `Tracker` is keyed only by map and side, so React preserves its `round` state. Team B's screen still says “Round 6: did they do it?” and the answers now write to team B's marks.
- **What should come out:** The new team's tracker should open with no round selected; the round selection belongs to the previous upcoming match. The marks themselves are separately keyed by team.
- **Confidence:** High that the selection persists for this input; medium-high that carrying it to a different upcoming match is unintended.

### 3. Address

#### Malformed percent-encoding crashes address parsing

- **File/line:** `web/src/data/view.ts:23`.
- **Input:** `#/brief/%E0%A4%A/97/haven/defense`.
- **What comes out:** `parse` throws `URIError: URI malformed` while decoding the route component, instead of returning a view that the app can recover from.
- **What should come out:** Reject the malformed address safely (the reproducer expects `{}`), so a hand-edited link cannot crash rendering.
- **Confidence:** High. Reproduced by `web/src/data/view-malformed.test.ts` with `npm --prefix web test -- src/data/view-malformed.test.ts`; Vitest fails at `view.ts:23` with that `URIError`.

### 4. Edges

#### The manual tracker stops at 12 side-rounds, even in overtime

- **File/lines:** `web/src/brief/live.ts:3-5`; `web/src/brief/Tracker.tsx:79-95, 127-141`.
- **Input:** A tracked match reaches overtime after the team has already played 12 rounds on the selected side.
- **What comes out:** The tracker has only 12 round cells; after round 12 its “Onward” action is “Done”. There is no way to enter that side's next overtime round, so its live forecast cannot include that observation.
- **What should come out:** The coach should be able to record overtime side-rounds and have the live forecast follow those marks.
- **Confidence:** High.

No other concrete edge failure was established. I checked zero-round timeline behavior, no-film lineup labels, and the same-place habit identity path; these did not produce a demonstrated wrong screen from the reviewed inputs.

## Round 2: the brief

### Second round: all three findings are right

Repair them.

#### 1. The round of another match

The key of `Tracker` in `BriefPage.tsx` gets the team as well. Change nothing else in that file: somebody else is working on it.

#### 2. The address

An address that cannot be decoded is as good as none: `parse` returns `{}`, and the page opens where it always opens. Move your test into `view.test.ts` and delete `view-malformed.test.ts`.

#### 3. Overtime

- `Marks` in `live.ts` says how many rounds of the side there are to talk about. Call it `rounds`: 12, or as many as it takes once a coach has said something about a later one. `set` lengthens what is kept, and what is already in the browser's storage stays valid.
- `Tracker` shows that many cells, and the open round if it is one more. When something has been said about the last one, a cell "+" follows it, for screen readers "Add a round of overtime". It opens the next round. If nobody says anything about that round, it is gone again when it is closed.
- On a wide screen all cells stay in one row, however many there are, so that the map above does not jump. On a phone they go six to a row, as today.
- `HabitList` counts what is still to come from the same `rounds`. In overtime it must never say "-1 to come".
- The forecast itself needs nothing new: `after` takes any number of rounds.
- There is no DOM in our tests, so `useMarks` cannot be tested as it is. Put what can go wrong, lengthening and counting, into small functions without React and test those in `web/src/brief/live.test.ts`.

I add the steps to `web/tools/match-day.mjs` myself, because they need the data.

Follow AGENTS.md: Tailwind classes, short plain American English, a comment says why and never what. No new dependency. Leave `REVIEW-WEB.md` as it is. Do not commit.

Done when `npm run typecheck`, `npm test` and `npm run build` in `web` pass and `node tools/inspect.mjs "C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"` has nothing to report.

## Round 2: Junie's answer

Repaired all three findings without using match data or committing changes.

### Changes
- Scoped the `Tracker` key by match, team, map, and side; this is the only change in `BriefPage.tsx`.
- Made malformed route decoding return `{}` and moved the regression test into `view.test.ts`, removing the old test file.
- Added expandable overtime tracking, preserved existing stored marks, made the desktop tracker stay in one row, and clamped remaining-round counts.
- Added pure live-round tests in `web/src/brief/live.test.ts`; left `REVIEW-WEB.md` untouched.

### Verification
- `npm run typecheck`, `npm test` (62 tests), and `npm run build` passed in `web`.
- `npm run tour` reported 0 problems; `node tools/inspect.mjs "C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"` reported nothing; `git diff --check` passed.

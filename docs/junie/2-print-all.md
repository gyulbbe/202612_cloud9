# The whole brief on paper

Junie built the button ([`86f7bba`](https://github.com/gyulbbe/202612_cloud9/commit/86f7bba)) and changed it after we had printed every brief with real data ([`ea3ca3d`](https://github.com/gyulbbe/202612_cloud9/commit/ea3ca3d)). Claude Code simplified the result ([`79e0872`](https://github.com/gyulbbe/202612_cloud9/commit/79e0872)). [Back to all jobs](README.md)

## Round 1: the brief

### Print the whole brief at once

A coach hands out one sheet of paper per map and side. Today they open each map and side and press Print. Give them one button for all the sheets that have something to say.

#### What it does

- `web/src/brief/Header.tsx` has the button "Print" for the sheet on screen. Next to it goes "Print all 5", where the number is how many sheets there are.
- A sheet is a map and side with at least one numbered habit: `numbered(map, side)` in `web/src/brief/model.ts`. Maps come in the order of the tabs. On each map the side with more numbered habits comes first, and defense if both have the same number. Put this choice into `model.ts` as `sheetsOf(brief)`, so that it can be tested.
- Every sheet looks exactly like the one that "Print" gives for that map and side on the evening before: one landscape page, with team, map, side and date at the top. No round of the match has been played, and no habit is open.
- Nothing changes on screen: not the map, not the round, not the address, not what is open. Afterward everything is as it was.
- No empty page at the end.
- With fewer than two such sheets there is no second button.

#### How printing works today

`BriefPage` is both the screen and the sheet. Tailwind's `print:` variants leave out what does not belong on paper. `useOneSheet` in `paper.ts` picks the size of the text when the browser fires `beforeprint`. `MapStage` measures its box and scales the picture for paper.

Probably the simplest way: while printing, render one `BriefPage` per sheet, laid out but out of sight on screen, wait until every map has its size and its film is loaded, call `window.print()`, and take the copies away on `afterprint`. Then keep in mind:

- The page on screen must not be printed as well.
- Ids inside the SVG, such as `floor` and `tell` in `MapStage.tsx`, have to be unique when several maps are on one page.
- The copies must not write to the address, move the focus or be read by a screen reader.
- What is kept for a team between visits (marks, picks) must not be changed by a copy.

#### Rules

Follow AGENTS.md. Style with Tailwind classes. No new dependency. Short, plain American English on screen. A comment says why, never what. Do not commit.

You do not have the data of the app, so you cannot open it. I run it with data and tell you what I see on paper.

#### Done when

- a unit test in `web/src/brief/model.test.ts` checks which sheets are chosen and in which order,
- `web/tools/tour.mjs` checks, for every match and team that has the button, that "Print all" gives as many pages as the button says. In the tour, replace `window.print` by a function that remembers it was called, press the button, wait for the call, and count the pages of `page.pdf()`. I run the tour,
- in `web`, `npm run typecheck`, `npm test` and `npm run build` pass,
- `node tools/inspect.mjs "C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"` in the root has nothing to report. It takes about two minutes.

## Round 1: Junie's answer

Implemented batch printing for every numbered map/side sheet, with copies rendered inert and off-screen until each map and reel is ready. The printed set starts from the evening-before view and cleans up after printing without changing the live page.

### Changes
- Added testable `sheetsOf(brief)` ordering and a conditional “Print all N” button.
- Added print copies, readiness gating, after-print cleanup, and unique sanitized SVG IDs.
- Extended the tour to compare the PDF page count with the button’s sheet count.

### Verification
- `npm run typecheck`, `npm test` (58 tests), `npm run build`, `node --check web/tools/tour.mjs`, and `git diff --check` passed.
- IntelliJ inspection reported “Nothing to report.”

### Notes
- The data-backed tour and actual paper output were not run because the app’s match data is unavailable here.

## Round 2: the brief

### Second round: I printed it with real data

It works: 29 briefs have the button, the largest has 8 sheets, and it takes at most half a second from the click to the print. Page by page I compared the paper with 93 single prints. Here is what I found.

#### On paper

1. **The marks of a match in progress get into the copies.** For the next match a coach taps what they saw, `useMarks` keeps it, and every copy reads it back. The sheets have to be the ones of the evening before: a copy knows no marks and no picks.
2. **Printing during the opening move prints the film instead of the forecast.** That is an old bug of "Print", not yours. On the first visit `useIntro` shows the film for 1.4 seconds, and the marks on the map fade in after that. Paper always shows the forecast. On `beforeprint` end the opening move (React needs `flushSync` there, because the browser takes its picture right after the event). In print nothing may fade: the two groups in `MapStage` with `transition-opacity duration-500 … delay-500`, and the canvas in `Dots`, whose dots are still on their way. When the forecast is shown, that canvas is empty anyway, so paper can do without it.
3. **Bars, the strips of rounds and the filled number marks are missing on paper**, also an old bug. Browsers leave out background colors unless the reader finds a checkbox. Set `print-color-adjust: exact` for the brief with a Tailwind class. Check that nothing becomes blue that is white today: `main` has `print:bg-transparent` for that reason.

#### In the code

4. `BriefPage` renders itself, and the page on screen now carries the state of a print job: five hooks and three effects. Take it apart:
   - `BriefPage.tsx` keeps the brief as it was, as a component that can also be a copy on paper.
   - A new file `PrintAll.tsx` holds everything about printing all: which copies are ready, the call of `window.print()`, the cleaning up on `afterprint`, and the container that is out of sight.
   - Nothing should be a prop that only passes something through twice. `sheetsOf(brief)` is worked out once, not in the header again.
   - Indent the JSX inside the fragment, if there still is one.
5. `sheetsOf` deserves the comment that you removed. It said why the order is what it is.
6. In `tour.mjs`: when `window.print` is never called, report it as a problem and go on with the tour. Today the tour would die there.

Everything else stays: the unique ids, the order of the sheets, the unit test, the count in the tour.

Done when, as before, `npm run typecheck`, `npm test` and `npm run build` in `web` pass and `node tools/inspect.mjs "C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"` has nothing to report. Do not commit.

## Round 2: Junie's answer

Refined batch printing so copies show the evening-before forecast without persisted match marks or picks.

### Changes
- Moved batch readiness, printing, cleanup, and the inert off-screen copies into `PrintAll`.
- Ended the intro synchronously before printing; disabled print-time fades and dots, and enabled exact print colors.
- Added coverage for inert paper marks and made the tour report a missing `window.print()` call while continuing.

### Verification
- Typecheck, 59 tests, production build, tour syntax, whitespace check, and IntelliJ inspection passed; inspection reported “Nothing to report.”

### Notes
- The data-backed tour was not run because match aggregates are unavailable.

# What has to hold for any film

Junie wrote eight properties and found that one of them does not hold ([`850babf`](https://github.com/gyulbbe/202612_cloud9/commit/850babf)). Then it repaired the engine ([`086f4d2`](https://github.com/gyulbbe/202612_cloud9/commit/086f4d2)). [Back to all jobs](README.md)

## Round 1: the brief

### Property tests for the forecasting engine

The tests in `engine/src/commonTest/kotlin/dejavu/engine` check worked examples. Add `HabitPropertiesTest.kt` next to them. It checks what has to hold for any film.

Use only `kotlin.test` and `kotlin.random.Random` with a fixed seed. No new dependency. At least 2,000 random cases per property, and the message of a failing assertion names the case, so that somebody can repeat it.

1. A forecast (`HabitModel.forecast`) lies between the league average and the player's own weighted rate on film.
2. The order of the matches in the history does not matter (to within 1e-12).
3. If all film is older by the same number of days, the forecast moves toward the league average, never away from it.
4. `afterRound`: after a round with the habit the forecast does not go down, after a round without it it does not go up, whatever the shift.
5. `distribution(n)` adds up to 1, and its mean is n times the probability.
6. `range(n, mass)` lies within 0..n, holds at least `mass`, and never gets narrower when `mass` grows.
7. The printed `percent` never crosses the lines of its `verdict`: 70 and up for LOCK, 50 to 69 for LIKELY, 30 to 49 for LEAN.
8. As long as the forecast stays between 0.5% and 99.5%, `afterSeeing(seen, rounds)` gives the same as that many calls of `afterRound` without a shift, in any order.

Draw the cases from the whole range the types allow: no film at all, one round, very old film, tiny and huge temperaments, probabilities close to 0 and 1.

If a property does not hold, do not weaken the test and do not change the engine. Report the counterexample and say which of the two you think is wrong.

Change no other file. Do not commit. Follow AGENTS.md: a comment says why, never what, in short plain American English.

Done when both of these pass:
- `./gradlew :engine:jvmTest :engine:jsNodeTest --console=plain`
- `node tools/inspect.mjs "C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"` has nothing to report about the new file. It takes about two minutes.

## Round 1: Junie's answer

Added `HabitPropertiesTest.kt` with eight fixed-seed properties, each running 2,000 cases. One property exposed an engine counterexample, so the requested test commands do not pass; no engine code was changed.

### Changes
- Added forecast bounds, history-order, aging, round update, distribution, range, verdict-percent, and `afterSeeing` properties.
- Included repeatable case indices and generated inputs in assertion messages; working tree contains only the requested new file.

### Verification
- JVM and JS suites each ran 42 tests; both fail the same distribution-mean case. The other seven new properties pass on both targets.
- IntelliJ inspection: “Nothing to report.”

### Notes
- Counterexample: `n=22`, `p=0.999999999999`, certainty `0.001`; distribution mean is `21.999978000021812`, versus expected `21.999999999978`. The engine’s lower bound on beta parameters likely causes the discrepancy, so the engine appears wrong relative to this property.

## Round 2: the brief

### Second round: your counterexample

You are right, and the engine is wrong. Repair it.

`betaBinomial` goes through log-gamma, which cannot take 0, so it keeps alpha and beta at 1e-9 or above. That moves the mean. Log-gamma is not needed at all: for a few dozen rounds the probabilities are short products, the way `logLikelihood` in the same file already computes them.

- P(k of n) = C(n, k) · α(α+1)…(α+k−1) · β(β+1)…(β+n−k−1) / ((α+β)(α+β+1)…(α+β+n−1)). Pair every factor on top with one below, so that nothing overflows.
- alpha = 0 means never and beta = 0 means always. Both have to come out exactly. A negative value, or both at 0, is a mistake of the caller: `require`.
- `logBetaBinomial`, `logGamma` and the Lanczos numbers are then used by nobody but `HabitModelTest`. Remove them, together with the test `logGammaMatchesFactorials`. The test that compares `logLikelihood` with `logBetaBinomial` compares it with `ln(betaBinomial(12, a, b)[5])` from now on.
- Leave `logLikelihood` as it is. The numbers we have published come out of it.
- Do not weaken the property test. Its cases and its tolerance stay.

Three remarks about your test:

- Use `kotlin.math.abs`. `(if (difference < 0) -difference else difference)` is hard to read.
- Say in one line above the class why it exists next to `HabitModelTest`.
- Property 6 compares only how long the two ranges are. Check that the wider one contains the narrower one.

Also add two cases to `HabitModelTest`: alpha = 0 and beta = 0 come out exactly.

Change no other file. Do not commit.

Done when both of these pass:
- `./gradlew :engine:jvmTest :engine:jsNodeTest :pipeline:test --console=plain`
- `node tools/inspect.mjs "C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"` has nothing to report.

## Round 2: Junie's answer

Replaced beta-binomial log-gamma evaluation with paired factor products and exact endpoint distributions for zero parameters. Updated the specified tests and properties without changing `logLikelihood`.

### Changes
- Removed the log-gamma implementation and its obsolete test; updated the likelihood comparison to use `ln(betaBinomial(...))`.
- Added exact alpha-zero/beta-zero cases and rejection checks for invalid parameters.
- Updated property readability and verified that higher-mass ranges contain lower-mass ranges.

### Verification
- `:engine:jvmTest`, `:engine:jsNodeTest`, and `:pipeline:test` passed.
- IntelliJ inspection reported “Nothing to report.”

## Round 3: the brief

### Third round: right, but longer than it has to be

The tests pass, log-gamma is gone, and the property holds. Three remarks:

1. `betaBinomial` can be two short loops without `fraction` and without branches for 0. With `total = alpha + beta`, multiply `(alpha + i) / (total + i)` for every round with the habit and `(beta + i) / (total + k + i)` for every round without it, the way `logLikelihood` below does. x / x is exactly 1, so alpha = 0 and beta = 0 come out exactly by themselves. C(n, k) fits into the first loop as `(n - i) / (i + 1)`: multiply by the whole number first and divide after, and it stays whole. Our alpha and beta are nowhere near the size at which a sum overflows.
2. One `require` for the three cases of wrong parameters is enough.
3. Make the line above `HabitPropertiesTest` a KDoc in plain words: `HabitModelTest` checks examples worked out by hand, this class checks what has to hold for any film.

Everything else stays, above all the tests. Change no other file. Do not commit.

Done when `./gradlew :engine:jvmTest :engine:jsNodeTest :pipeline:test --console=plain` passes and `node tools/inspect.mjs "C:/Program Files/JetBrains/IntelliJ IDEA 2024.2"` has nothing to report.

## Round 3: Junie's answer

Simplified beta-binomial probability calculation as requested while preserving the tests and prior changes.

### Changes
- Replaced the fraction helper and zero-parameter branches with two direct loops.
- Combined alpha/beta validation into one `require`; retained the separate nonnegative-`n` check.
- Changed the properties test comment to the requested KDoc.

### Verification
- `:engine:jvmTest`, `:engine:jsNodeTest`, and `:pipeline:test` passed.
- IntelliJ inspection reported “Nothing to report”; only the three previously involved engine files are modified.

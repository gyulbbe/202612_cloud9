@file:OptIn(ExperimentalJsExport::class)

package dejavu.engine

/** The engine as the web app sees it: plain numbers in, plain numbers out. */
@JsExport
public class LiveForecast internal constructor(private val inner: Forecast) {
    public val probability: Double get() = inner.probability
    public val league: Double get() = inner.league
    public val certainty: Double get() = inner.certainty
    public val evidenceRounds: Int get() = inner.evidenceRounds
    public val evidenceMatches: Int get() = inner.evidenceMatches
    public val verdict: String get() = inner.verdict.name
    public val percent: Int get() = inner.percent
    public val ownHabit: Boolean get() = inner.ownHabit
    public val surprise: Double get() = inner.surprise()

    public fun afterRound(seen: Boolean, shift: Double): LiveForecast = LiveForecast(inner.afterRound(seen, shift))
    public fun inRoundsWith(shift: Double): LiveForecast = LiveForecast(inner.inRoundsWith(shift))
    public fun distribution(rounds: Int): Array<Double> = inner.distribution(rounds).toTypedArray()
    public fun range(rounds: Int, mass: Double): Array<Int> = inner.range(rounds, mass).let { arrayOf(it.first, it.last) }
}

/** Rebuilds the forecast from the evidence shown on screen. */
@JsExport
public fun forecast(
    league: Double,
    seen: Array<Int>,
    rounds: Array<Int>,
    ageDays: Array<Double>,
    strength: Double,
    spread: Double,
    halfLifeDays: Double,
): LiveForecast {
    require(seen.size == rounds.size && seen.size == ageDays.size) { "evidence arrays differ in length" }
    val history = seen.indices.map { MatchTally(seen[it], rounds[it], ageDays[it]) }
    return LiveForecast(HabitModel.forecast(league, history, Temperament(strength, spread, halfLifeDays)))
}

/** Continues from a forecast that the pipeline already made. */
@JsExport
public fun resume(probability: Double, league: Double, certainty: Double, evidenceRounds: Int, evidenceMatches: Int): LiveForecast =
    LiveForecast(Forecast(probability, league, certainty, evidenceRounds, evidenceMatches))

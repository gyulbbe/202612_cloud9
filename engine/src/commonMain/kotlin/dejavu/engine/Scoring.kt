package dejavu.engine

import kotlin.math.sqrt

/**
 * Grades forecasts against what happened.
 *
 * [skill] is the share of the league-average forecast's error that knowing the player removes: 0 means "scouting them
 * told you nothing", 1 means "you knew exactly what was coming", below 0 means "you would have been better off guessing".
 */
public class Scorecard {
    private class Errors(var own: Double = 0.0, var league: Double = 0.0)

    private val byMatch = HashMap<Int, Errors>()

    public var forecasts: Int = 0
        private set
    public var rounds: Int = 0
        private set

    /**
     * One forecast for one match in which the habit showed up in [seen] of [played] rounds.
     * @param match keeps the rounds of one match together, because they are not independent of each other
     */
    public fun add(probability: Double, league: Double, seen: Int, played: Int, match: Int = 0) {
        add(match, brier(probability, seen, played), brier(league, seen, played))
        forecasts++
        rounds += played
    }

    public fun add(other: Scorecard) {
        for ((match, errors) in other.byMatch) add(match, errors.own, errors.league)
        forecasts += other.forecasts
        rounds += other.rounds
    }

    private fun add(match: Int, own: Double, league: Double) {
        val errors = byMatch.getOrPut(match) { Errors() }
        errors.own += own
        errors.league += league
    }

    private val leagueError: Double get() = byMatch.values.sumOf { it.league }
    private val ratio: Double get() = byMatch.values.sumOf { it.own } / leagueError

    public val skill: Double get() = if (leagueError == 0.0) 0.0 else 1 - ratio

    /** Standard error of [skill]: how much it would move if other matches had been played. Infinite with fewer than two of them. */
    public val uncertainty: Double
        get() {
            val matches = byMatch.size
            if (matches < 2 || leagueError == 0.0) return Double.POSITIVE_INFINITY
            val ratio = ratio
            val scatter = byMatch.values.sumOf { (it.own - ratio * it.league).let { d -> d * d } }
            return sqrt(scatter * matches / (matches - 1)) / leagueError
        }

    private fun brier(p: Double, seen: Int, played: Int): Double = seen * (1 - p) * (1 - p) + (played - seen) * p * p
}

/** "When we say 70 %, does it happen 70 % of the time?" */
public class Calibration(edges: List<Double> = DEFAULT_EDGES) {
    public class Bin(public val from: Double, public val to: Double) {
        internal var predicted = 0.0
        internal var happened = 0.0
        public var rounds: Int = 0
            internal set
        public var forecasts: Int = 0
            internal set
        public val said: Double get() = if (rounds == 0) 0.0 else predicted / rounds
        public val was: Double get() = if (rounds == 0) 0.0 else happened / rounds
    }

    public val bins: List<Bin> = edges.zipWithNext { a, b -> Bin(a, b) }

    public fun add(probability: Double, seen: Int, played: Int) {
        val bin = bins.lastOrNull { probability >= it.from } ?: return
        bin.predicted += probability * played
        bin.happened += seen
        bin.rounds += played
        bin.forecasts++
    }

    /** Average gap between what we said and what happened, weighted by rounds. */
    public val error: Double
        get() {
            val total = bins.sumOf { it.rounds }
            return if (total == 0) 0.0 else bins.sumOf { kotlin.math.abs(it.said - it.was) * it.rounds } / total
        }

    public companion object {
        public val DEFAULT_EDGES: List<Double> = listOf(0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0)
    }
}

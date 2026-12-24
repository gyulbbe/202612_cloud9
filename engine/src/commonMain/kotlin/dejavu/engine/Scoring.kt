package dejavu.engine

/**
 * Grades forecasts against what happened.
 *
 * [skill] is the share of the league-average forecast's error that knowing the player removes: 0 means "scouting him
 * told you nothing", 1 means "you knew exactly what was coming", below 0 means "you would have been better off guessing".
 */
public class Scorecard {
    private var squaredError = 0.0
    private var leagueSquaredError = 0.0

    public var forecasts: Int = 0
        private set
    public var rounds: Int = 0
        private set

    /** One forecast for one match in which the habit showed up in [seen] of [played] rounds. */
    public fun add(probability: Double, league: Double, seen: Int, played: Int) {
        squaredError += brier(probability, seen, played)
        leagueSquaredError += brier(league, seen, played)
        forecasts++
        rounds += played
    }

    public fun add(other: Scorecard) {
        squaredError += other.squaredError
        leagueSquaredError += other.leagueSquaredError
        forecasts += other.forecasts
        rounds += other.rounds
    }

    public val skill: Double get() = if (leagueSquaredError == 0.0) 0.0 else 1 - squaredError / leagueSquaredError

    private fun brier(p: Double, seen: Int, played: Int): Double = seen * (1 - p) * (1 - p) + (played - seen) * p * p
}

/** "When we say 70 %, does it happen 70 % of the time?" */
public class Calibration(private val edges: List<Double> = DEFAULT_EDGES) {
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

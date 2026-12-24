package dejavu.engine

import kotlin.math.ln
import kotlin.math.pow
import kotlin.math.roundToInt

/** What we saw of a habit in one earlier match: it showed up in [seen] of [rounds] rounds, [ageDays] days ago. */
public data class MatchTally(val seen: Int, val rounds: Int, val ageDays: Double) {
    init {
        require(rounds >= 0 && seen in 0..rounds) { "seen=$seen must be within 0..rounds=$rounds" }
        require(ageDays >= 0.0) { "ageDays=$ageDays must not be negative: a forecast may only use the past" }
    }
}

/**
 * How one kind of habit behaves across the whole league. Learned from earlier matches, never from the match we forecast.
 *
 * @property strength rounds of evidence the league average is worth before we start believing the player instead
 * @property spread how steady the habit is between matches: small = switched on or off per match, large = same every match
 * @property halfLifeDays evidence this old counts half
 */
public data class Temperament(val strength: Double, val spread: Double, val halfLifeDays: Double) {
    init {
        require(strength > 0 && spread > 0 && halfLifeDays > 0) { "temperament values must be positive: $this" }
    }
}

/**
 * A forecast for the next match.
 *
 * The habit's rate in that match is itself uncertain, so it is a Beta distribution with mean [probability] and
 * concentration [certainty]. That is what lets the forecast move quickly once rounds of the match have been seen.
 */
public data class Forecast(
    val probability: Double,
    val league: Double,
    val certainty: Double,
    val evidenceRounds: Int,
    val evidenceMatches: Int,
) {
    /** The same habit after watching [rounds] more rounds of the match and seeing it in [seen] of them. */
    public fun afterSeeing(seen: Int, rounds: Int): Forecast {
        require(rounds >= 0 && seen in 0..rounds) { "seen=$seen must be within 0..rounds=$rounds" }
        val total = certainty + rounds
        return copy(probability = (certainty * probability + seen) / total, certainty = total)
    }

    /** The same habit in rounds that move everybody's odds by [shift], see [Budget]. */
    public fun inRoundsWith(shift: Double): Forecast =
        if (shift == 0.0) this else copy(probability = shifted(probability, shift), league = shifted(league, shift))

    /**
     * The same habit after one more round of the match.
     * @param shift what the money in that round did to the odds. A trip that is missing on an eco says next to nothing.
     */
    public fun afterRound(seen: Boolean, shift: Double = 0.0): Forecast {
        val expected = shifted(probability, shift)
        val total = certainty + 1
        val moved = probability + ((if (seen) 1.0 else 0.0) - expected) / total
        // Without a shift this can never leave 0..1. With one, a surprise could push it over the edge.
        return copy(probability = moved.coerceIn(minOf(probability, NEVER), maxOf(probability, 1 - NEVER)), certainty = total)
    }

    /** Probability of seeing the habit exactly k times in the next [rounds] rounds, for k = 0..[rounds]. */
    public fun distribution(rounds: Int): DoubleArray =
        betaBinomial(rounds, certainty * probability, certainty * (1 - probability))

    /** The central range that holds the count with at least [mass] probability. */
    public fun range(rounds: Int, mass: Double = 0.8): IntRange {
        val tail = (1 - mass) / 2
        val p = distribution(rounds)
        var low = 0
        var below = p[0]
        while (low < rounds && below <= tail) below += p[++low]
        var high = rounds
        var above = p[rounds]
        while (high > low && above <= tail) above += p[--high]
        return low..high
    }

    /** How much knowing this changes what you would expect from any other team, in bits per round. */
    public fun surprise(): Double {
        val p = probability.coerceIn(EPS, 1 - EPS)
        val q = league.coerceIn(EPS, 1 - EPS)
        return (p * ln(p / q) + (1 - p) * ln((1 - p) / (1 - q))) / ln(2.0)
    }

    public val verdict: Verdict
        get() = Verdict.of(probability, league)

    /** Whether it is this player's own: clearly more than anybody else would do in the same place. */
    public val ownHabit: Boolean
        get() = probability >= 1.5 * league || probability - league >= 0.15

    /** The whole number to print. 69.6% is "Likely 69%": rounded up it would contradict the word next to it. */
    public val percent: Int
        get() {
            val nearest = (probability * 100).roundToInt()
            return if (Verdict.of(nearest / 100.0, league) == verdict) nearest else (probability * 100).toInt()
        }
}

/** How a coach should treat a forecast. The cut-offs are fixed here so the brief and the backtest can never disagree. */
public enum class Verdict {
    /** Expect it in at least 7 rounds of 10. */
    LOCK,

    /** Expect it in more rounds than not. */
    LIKELY,

    /** Not a majority, but clearly this player's own and not just what everyone does. */
    LEAN,

    /** Looks like a pattern on film. Do not prepare for it. */
    NOISE,
    ;

    public companion object {
        public fun of(probability: Double, league: Double): Verdict = when {
            probability >= 0.70 -> LOCK
            probability >= 0.50 -> LIKELY
            probability >= 0.30 && probability >= 1.5 * league -> LEAN
            else -> NOISE
        }
    }
}

/** Turns film into a forecast. */
public object HabitModel {
    /**
     * @param league how often anyone does this in the same spot (same map, side and agent)
     * @param history this player's earlier matches
     */
    public fun forecast(league: Double, history: List<MatchTally>, temperament: Temperament): Forecast {
        var weight = 0.0
        var weightedRate = 0.0
        var rounds = 0
        var matches = 0
        for (m in history) {
            if (m.rounds == 0) continue
            val worth = worth(m.rounds, m.ageDays, temperament)
            weight += worth
            weightedRate += worth * m.seen / m.rounds
            rounds += m.rounds
            matches++
        }
        return conclude(league, weightedRate, weight, rounds, matches, temperament)
    }

    /**
     * How many independent rounds of evidence one earlier match is worth.
     *
     * Rounds of one match resemble each other, so 12 rounds of one match say less than 12 rounds of twelve matches.
     */
    public fun worth(rounds: Int, ageDays: Double, temperament: Temperament): Double {
        val s = temperament.spread
        return rounds * (s + 1) / (s + rounds) * 0.5.pow(ageDays / temperament.halfLifeDays)
    }

    /** Blends the player's own rate with the league average. [weightedRate] is the sum of worth x rate over matches. */
    public fun conclude(
        league: Double,
        weightedRate: Double,
        weight: Double,
        rounds: Int,
        matches: Int,
        temperament: Temperament,
    ): Forecast {
        require(league in 0.0..1.0) { "league=$league must be a probability" }
        val total = temperament.strength + weight
        val p = (temperament.strength * league + weightedRate) / total
        // Two reasons to be unsure about the next match: matches differ (spread), and we may misjudge the player (total).
        val betweenMatches = 1 / (temperament.spread + 1)
        val variance = betweenMatches + (1 - betweenMatches) / (total + 1)
        return Forecast(p, league, 1 / variance - 1, rounds, matches)
    }
}

internal const val EPS: Double = 1e-9

/** We never call anything rarer or more certain than this because of a single round. */
private const val NEVER = 0.005

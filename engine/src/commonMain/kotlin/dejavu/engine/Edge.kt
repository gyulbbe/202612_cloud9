package dejavu.engine

import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.sqrt

/**
 * What a choice is worth, in win probability: [gain] is the best estimate and [error] its standard error.
 * Everything here is measured on league rounds in which the same habit was on the map.
 *
 * [low] and [high] are the ends of the 95% interval.
 */
public data class Edge(val gain: Double, val error: Double, val rounds: Int) {
    public val low: Double get() = gain - Z95 * error
    public val high: Double get() = gain + Z95 * error

    /** How sure we are that the gain is real and points this way. */
    public val confidence: Double get() = if (error <= 0.0) 1.0 else normalCdf(abs(gain) / error)

    /** How often a gain this far from zero turns up by luck alone, in either direction. */
    public val luck: Double get() = if (error <= 0.0) 0.0 else 2 * (1 - normalCdf(abs(gain) / error))

    /**
     * Pulls a small, noisy sample towards what we know from the wider [parent] group.
     * @param between how much such groups really differ from each other (standard deviation)
     */
    public fun shrunkTo(parent: Edge, between: Double): Edge {
        val priorVariance = parent.error * parent.error + between * between
        val ownVariance = error * error
        if (ownVariance <= 0.0) return this
        val w = priorVariance / (priorVariance + ownVariance)
        return Edge(
            gain = w * gain + (1 - w) * parent.gain,
            error = sqrt(priorVariance * ownVariance / (priorVariance + ownVariance)),
            rounds = rounds,
        )
    }
}

/**
 * Which of [edges] still stand after asking that many questions at once (Benjamini-Hochberg).
 *
 * Eighty honest looks at pure noise produce eight "90 % certain" findings. This keeps the share of such flukes among
 * everything we report to a coach below [flukes].
 */
public fun survivors(edges: List<Edge>, flukes: Double = 0.05): List<Boolean> {
    val ranked = edges.indices.sortedBy { edges[it].luck }
    val last = ranked.indices.lastOrNull { edges[ranked[it]].luck <= flukes * (it + 1) / edges.size } ?: -1
    val kept = ranked.take(last + 1).toSet()
    return edges.indices.map { it in kept }
}

/**
 * How much the groups behind [edges] really differ from each other (standard deviation), once the noise in each of
 * them is taken out (DerSimonian-Laird). Zero when noise alone explains the differences.
 */
public fun spreadBetween(edges: List<Edge>): Double {
    val sure = edges.filter { it.error > 0 }
    if (sure.size < 2) return 0.0
    val weights = sure.map { 1 / (it.error * it.error) }
    val total = weights.sum()
    val center = sure.indices.sumOf { weights[it] * sure[it].gain } / total
    val excess = sure.indices.sumOf { weights[it] * (sure[it].gain - center).let { d -> d * d } } - (sure.size - 1)
    return sqrt((excess / (total - weights.sumOf { it * it } / total)).coerceAtLeast(0.0))
}

/** This many standard errors to either side hold 95% of a normal distribution. */
public const val Z95: Double = 1.959963984540054

/** Standard normal distribution function (Abramowitz & Stegun 26.2.17, error below 1e-7). */
public fun normalCdf(z: Double): Double {
    if (z < 0) return 1 - normalCdf(-z)
    val t = 1 / (1 + 0.2316419 * z)
    val poly = t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
    return 1 - 0.3989422804014327 * exp(-z * z / 2) * poly
}

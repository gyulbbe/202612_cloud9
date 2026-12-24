package dejavu.engine

import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.sqrt

/**
 * What a choice is worth, in win probability: [gain] is the best estimate and [error] its standard error.
 * Everything here is measured on league rounds in which the same habit was on the map.
 */
public data class Edge(val gain: Double, val error: Double, val rounds: Int) {
    public val low: Double get() = gain - Z90 * error
    public val high: Double get() = gain + Z90 * error

    /** How sure we are that the gain is real and points this way. */
    public val confidence: Double get() = if (error <= 0.0) 1.0 else normalCdf(abs(gain) / error)

    /** We only tell a coach to change the plan when the 90 % interval stays on one side of zero. */
    public val proven: Boolean get() = low > 0 || high < 0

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

internal const val Z90: Double = 1.6448536269514722

/** Standard normal distribution function (Abramowitz & Stegun 26.2.17, error below 1e-7). */
public fun normalCdf(z: Double): Double {
    if (z < 0) return 1 - normalCdf(-z)
    val t = 1 / (1 + 0.2316419 * z)
    val poly = t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
    return 1 - 0.3989422804014327 * exp(-z * z / 2) * poly
}

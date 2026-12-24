package dejavu.engine

import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.ln
import kotlin.math.sin

/** Beta-binomial probabilities for k from 0 to n. Written for n up to a few dozen rounds. */
public fun betaBinomial(n: Int, alpha: Double, beta: Double): DoubleArray {
    require(n >= 0) { "n=$n must not be negative" }
    val a = alpha.coerceAtLeast(EPS)
    val b = beta.coerceAtLeast(EPS)
    return DoubleArray(n + 1) { k -> exp(logBetaBinomial(k, n, a, b)) }
}

/** log P(k of n) under a Beta-binomial. */
public fun logBetaBinomial(k: Int, n: Int, alpha: Double, beta: Double): Double =
    logGamma(n + 1.0) - logGamma(k + 1.0) - logGamma(n - k + 1.0) +
        logBeta(k + alpha, n - k + beta) - logBeta(alpha, beta)

/**
 * How well a Beta-binomial explains [seen] of [rounds], up to a constant that does not depend on [alpha] and [beta].
 *
 * This is called hundreds of millions of times while tuning, so it multiplies the rising factorials and takes a single logarithm.
 * Safe from underflow for the few dozen rounds a match can have.
 */
public fun logLikelihood(seen: Int, rounds: Int, alpha: Double, beta: Double): Double {
    val a = alpha.coerceAtLeast(EPS)
    val b = beta.coerceAtLeast(EPS)
    var product = 1.0
    for (i in 0 until seen) product *= (a + i) / (a + b + i)
    for (i in 0 until rounds - seen) product *= (b + i) / (a + b + seen + i)
    return ln(product.coerceAtLeast(1e-300))
}

private fun logBeta(a: Double, b: Double): Double = logGamma(a) + logGamma(b) - logGamma(a + b)

private val LANCZOS = doubleArrayOf(
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
)

/** Lanczos approximation, good to about 15 digits for positive x. Kotlin's common library has no log-gamma. */
public fun logGamma(x: Double): Double {
    if (x < 0.5) return ln(PI / sin(PI * x)) - logGamma(1 - x)
    val y = x - 1
    var sum = LANCZOS[0]
    for (i in 1 until LANCZOS.size) sum += LANCZOS[i] / (y + i)
    val t = y + 7.5
    return 0.5 * ln(2 * PI) + (y + 0.5) * ln(t) - t + ln(sum)
}

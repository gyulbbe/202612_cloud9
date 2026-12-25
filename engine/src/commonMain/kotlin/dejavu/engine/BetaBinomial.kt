package dejavu.engine

import kotlin.math.ln

/** Beta-binomial probabilities for k from 0 to n. Written for n up to a few dozen rounds. */
public fun betaBinomial(n: Int, alpha: Double, beta: Double): DoubleArray {
    require(n >= 0) { "n=$n must not be negative" }
    require(alpha >= 0.0 && beta >= 0.0 && (alpha > 0.0 || beta > 0.0)) {
        "alpha=$alpha and beta=$beta must be nonnegative and not both zero"
    }

    val total = alpha + beta
    return DoubleArray(n + 1) { k ->
        var probability = 1.0
        for (i in 0 until k) {
            probability *= (n - i).toDouble()
            probability /= i + 1
            probability *= (alpha + i) / (total + i)
        }
        for (i in 0 until n - k) probability *= (beta + i) / (total + k + i)
        probability
    }
}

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

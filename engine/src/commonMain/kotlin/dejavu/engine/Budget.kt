package dejavu.engine

import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.ln

/** What a team can afford in a round. */
public enum class Money { PISTOL, ECO, HALF, FULL }

/** One habit in those rounds of one match in which there was this much [money]. */
public class MoneyTally(public val money: Money, public val probability: Double, public val seen: Int, public val rounds: Int) {
    init {
        require(rounds > 0 && seen in 0..rounds) { "seen=$seen must be within 0..rounds=$rounds" }
    }
}

/**
 * How money moves the odds of using one kind of utility. A free camera does not care; a trip that costs credits does.
 *
 * The [shifts] are log-odds in the order of [Money]: 0 changes nothing, -1.8 turns an even chance into 14%.
 */
public class Budget(private val shifts: List<Double>) {
    init {
        require(shifts.size == Money.entries.size) { "one shift for each kind of round" }
    }

    public operator fun get(money: Money): Double = shifts[money.ordinal]

    public companion object {
        public val INDIFFERENT: Budget = Budget(Money.entries.map { 0.0 })

        /** Shifts of similar utility rarely differ by more than this. Keeps a rare ability close to its [learn] parent. */
        private const val SCATTER = 0.5

        /**
         * Finds the shifts under which the [tallies] were least surprising.
         * @param parent what similar utility does, for abilities that are too rare to speak for themselves
         */
        public fun learn(tallies: List<MoneyTally>, parent: Budget = INDIFFERENT): Budget {
            val byMoney = tallies.groupBy { it.money }
            return Budget(Money.entries.map { climb(byMoney[it].orEmpty(), parent[it]) })
        }

        /** Newton's method. The sum is concave in the shift, so there is one top and we get there. */
        private fun climb(tallies: List<MoneyTally>, parent: Double): Double {
            var shift = parent
            repeat(20) {
                var slope = (parent - shift) / (SCATTER * SCATTER)
                var bend = 1 / (SCATTER * SCATTER)
                for (t in tallies) {
                    val p = shifted(t.probability, shift)
                    slope += t.seen - t.rounds * p
                    bend += t.rounds * p * (1 - p)
                }
                val step = (slope / bend).coerceIn(-1.0, 1.0)
                shift += step
                if (abs(step) < 1e-9) return shift
            }
            return shift
        }
    }
}

/** The probability [p] after its log-odds move [by] this much. */
internal fun shifted(p: Double, by: Double): Double {
    if (by == 0.0) return p
    val q = p.coerceIn(EPS, 1 - EPS)
    return 1 / (1 + exp(-(ln(q / (1 - q)) + by)))
}

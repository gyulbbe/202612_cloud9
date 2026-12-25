package dejavu.rehearsal

import kotlin.math.abs

/** What a stand-in made of one order to use something. */
public enum class Result {
    /** The right ability, close enough to the right place at the right time. */
    DONE,

    /** They used it, but too far away. */
    ELSEWHERE,

    /** They used it in the right place, but too early or too late. */
    OFF_TIME,

    /** They did not use it at all. Counts just as much as the other failures. */
    MISSED,
}

/**
 * How one order went.
 *
 * @property meters how far away from the right place they used it. Null when they did not.
 * @property seconds how much too late, or too early when it is negative. Null when they did not use it, and before the round.
 */
public data class Outcome(val result: Result, val meters: Double? = null, val seconds: Double? = null)

/** Compares what stand-ins did with what they were told. */
public object Score {
    /** Meters. Closer than this, the other side runs into the same thing. */
    public const val METERS: Double = Dealer.ALIKE

    /** Seconds. Before the round starts, only the place counts. */
    public const val SECONDS: Double = 3.0

    private class Pair(val order: Int, val act: Int, val metersOff: Double, val secondsOff: Double?) {
        val misfit get() = metersOff / METERS + abs(secondsOff ?: 0.0) / SECONDS
        val outcome get() = Outcome(if (metersOff > METERS) Result.ELSEWHERE else if (abs(secondsOff ?: 0.0) > SECONDS) Result.OFF_TIME else Result.DONE, metersOff, secondsOff)
    }

    /**
     * @param done everything this stand-in used in the round
     * @return one outcome for every order, in the order of [Seat.setUp] and then [Seat.uses]
     */
    public fun of(seat: Seat, done: List<Act>): List<Outcome> {
        val orders = seat.setUp + seat.uses
        val pairs = orders.indices.flatMap { o ->
            val order = orders[o]
            val before = o < seat.setUp.size
            done.indices.filter { done[it].ability == order.ability && done[it].at < 0 == before }
                .map { Pair(o, it, order.place.spot.metersTo(done[it].spot), if (before) null else done[it].at - order.at) }
        }
        val outcomes = MutableList(orders.size) { Outcome(Result.MISSED) }
        val ordered = HashSet<Int>()
        val used = HashSet<Int>()
        // Somebody may use the same thing twice. What fits best belongs together.
        for (pair in pairs.sortedBy { it.misfit }) if (pair.order !in ordered && pair.act !in used) {
            ordered += pair.order
            used += pair.act
            outcomes[pair.order] = pair.outcome
        }
        return outcomes
    }
}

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

/** Compares what stand-ins did with what they were told. */
public object Score {
    /** Meters. Closer than this, the other side runs into the same thing. */
    public const val METERS: Double = Dealer.ALIKE

    /** Seconds. Before the round starts, only the place counts. */
    public const val SECONDS: Double = 3.0

    private class Pair(val order: Int, val act: Int, val metersOff: Double, val secondsOff: Double) {
        val misfit get() = metersOff / METERS + secondsOff / SECONDS
        val result get() = if (metersOff > METERS) Result.ELSEWHERE else if (secondsOff > SECONDS) Result.OFF_TIME else Result.DONE
    }

    /**
     * @param done everything this stand-in used in the round
     * @return one result for every order, in the order of [Seat.setUp] and then [Seat.uses]
     */
    public fun of(seat: Seat, done: List<Act>): List<Result> {
        val orders = seat.setUp + seat.uses
        val pairs = orders.indices.flatMap { o ->
            val order = orders[o]
            val before = o < seat.setUp.size
            done.indices.filter { done[it].ability == order.ability && done[it].at < 0 == before }
                .map { Pair(o, it, order.place.spot.metersTo(done[it].spot), if (before) 0.0 else abs(done[it].at - order.at)) }
        }
        val results = MutableList(orders.size) { Result.MISSED }
        val ordered = HashSet<Int>()
        val used = HashSet<Int>()
        // Somebody may use the same thing twice. What fits best belongs together.
        for (pair in pairs.sortedBy { it.misfit }) if (pair.order !in ordered && pair.act !in used) {
            ordered += pair.order
            used += pair.act
            results[pair.order] = pair.result
        }
        return results
    }
}

package dejavu.rehearsal

import kotlin.math.ceil
import kotlin.math.roundToInt

/**
 * One player's part in a round that was really played.
 *
 * @property steps where they were at second 0, 1, 2 and so on, for as long as they lived
 */
public class Take(public val agent: String, public val steps: List<Spot>, public val acts: List<Act>)

/** An ability they really used, [at] seconds into the round. Negative while the barriers were still up. */
public data class Act(val at: Double, val ability: String, val spot: Spot, val facing: Int? = null)

/**
 * Turns what a player did into what their stand-in is told.
 *
 * Many sets of orders can be spoken in time and walked in time. It takes the one whose listener does the most of the
 * abilities at the right place, and then stays closest to the player, second by second.
 */
public class Director(private val callouts: Callouts, private val voice: Voice = Voice(), private val limits: Limits = Limits()) {
    /**
     * @property setUps the most abilities one seat puts down before the round starts
     * @property moves the most walks one seat does during the round
     * @property uses the most abilities one seat uses during the round
     */
    public class Limits(public val setUps: Int = Seat.MOST_SET_UPS, public val moves: Int = Seat.MOST_MOVES, public val uses: Int = Seat.MOST_USES)

    /** @param spawn where the team comes in before the round */
    public fun seat(take: Take, spawn: Spot? = null): Seat {
        require(take.steps.isNotEmpty()) { "nobody can stand in for somebody who was not there" }
        val steps = take.steps.take(Seat.ENDS.toInt() + 1)
        val possible = take.acts.filter { it.at <= steps.lastIndex }.sortedBy { it.at }
        val setUp = possible.filter { it.at < 0 }.take(limits.setUps).map { use(it, 0.0) }
        val start = callouts.at(steps.first())
        val orders = Plan(steps, apart(possible.filter { it.at >= 0 }).take(limits.uses)).best()
        return Seat(take.agent, setUp, start, orders, possible.size - setUp.size - orders.count { it is Use }, Seat.waysBefore(setUp, start, spawn, callouts.floor))
    }

    private fun use(act: Act, at: Double = act.at) = Use(at, callouts.at(act.spot), act.ability, act.facing)

    /** Leaves out what comes so soon after the one before that nobody could hear or do both. */
    private fun apart(acts: List<Act>): List<Act> = acts.fold(emptyList()) { kept, act ->
        val words = voice.seconds(Voice.NOW) + 2 * Voice.BREATH + voice.seconds(Voice.use(act.ability))
        if (kept.isEmpty() || act.at - kept.last().at >= maxOf(APART, words)) kept + act else kept
    }

    /** Somebody who has just arrived at step [at] by following the orders so far. [cost] is how far off they were on the way. */
    private class Arrival(val at: Int, val tick: Int, val cost: Double, val before: Arrival?, val move: Move?) {
        fun moves(): List<Move> = generateSequence(this) { it.before }.mapNotNull { it.move }.toList().asReversed()
    }

    /** Looks for the best walks in steps of half a second, with one table for those who have been told once, twice and so on. */
    private inner class Plan(private val steps: List<Spot>, private val acts: List<Act>) {
        private val end = steps.lastIndex * TICKS
        private val real = List(end + 1) { i -> if (i % TICKS == 0) steps[i / TICKS] else steps[i / TICKS].towards(steps[i / TICKS + 1], (i % TICKS).toDouble() / TICKS) }
        private val named = steps.map(callouts::at)
        private val paths = Paths(steps, callouts.floor)
        private val busy = voice.script(acts.map { use(it) })
        private val due = arrayOfNulls<List<Act>>(end + 1).also { due -> acts.groupBy { (it.at * TICKS).roundToInt().coerceIn(0, end) }.forEach { (tick, them) -> due[tick] = them } }
        private val strolls = HashMap<Int, Stroll?>()

        /** Where an order can lead: to places where the player stopped, set off, turned or used something. */
        private val stops = (turns(0, steps.lastIndex) + acts.map { it.at.roundToInt().coerceAtMost(steps.lastIndex) }).distinct().sorted()

        /** The seconds between [from] and [to] that are needed to tell where they were at any time, give or take [LOOSE] meters. */
        private fun turns(from: Int, to: Int): List<Int> {
            fun off(i: Int) = steps[i].metersTo(steps[from].towards(steps[to], (i - from).toDouble() / (to - from)))
            val far = (from + 1 until to).maxByOrNull(::off)
            return if (far == null || off(far) <= LOOSE) listOf(from, to) else turns(from, far) + turns(far, to)
        }

        /** A walk from one step to another, and where somebody is on it, tick by tick after they were told. */
        private inner class Stroll(from: Int, to: Int) {
            private val way = paths.way(from, to)
            private val order = Move(0.0, named[to], way, if (named[from].name == named[to].name) callouts.towards(steps[from], steps[to]) else null)
            val words = voice.seconds(Voice.move(order))

            val spots = List(ticks(Stride.seconds(way.meters))) { way.after((it.toDouble() / TICKS - Stride.reaction) * Stride.metersPerSecond) }

            fun at(tick: Int) = order.copy(at = tick.toDouble() / TICKS)
        }

        private fun stroll(from: Int, to: Int): Stroll? = strolls.getOrPut(from * steps.size + to) { if (paths.meters(from, to) in SHORT..FAR) Stroll(from, to) else null }

        fun best(): List<Order> {
            // Better than nothing: who stays where they started.
            var winner = Arrival(0, 0, 0.0, null, null).let { it to (0..end).sumOf { tick -> off(steps[0], tick) } }
            var table = arrayOfNulls<Arrival>(steps.size * (end + 1)).also { it[0] = Arrival(0, 0, 0.0, null, null) }
            for (told in 0..limits.moves) {
                val next = arrayOfNulls<Arrival>(table.size)
                for (at in stops) {
                    var here: Arrival? = null
                    var cost = 0.0
                    for (tick in 0..end) {
                        table[at * (end + 1) + tick]?.let { if (here == null || it.cost < cost) { here = it; cost = it.cost } }
                        val from = here ?: continue
                        // Nobody gets closer again by going on: from here it only costs more.
                        if (cost >= winner.second) break
                        if (told < limits.moves) for (to in stops) if (to > at) {
                            val stroll = stroll(at, to)?.takeIf { canBeSaid(it, tick, from.move?.at ?: 0.0) } ?: continue
                            val then = tick + stroll.spots.size
                            val cell = to * (end + 1) + then
                            val limit = minOf(winner.second, if (then > end) Double.MAX_VALUE else next[cell]?.cost ?: Double.MAX_VALUE)
                            var total = cost + WORTH * TICKS
                            var t = tick
                            while (t < then && t <= end && total < limit) { total += off(stroll.spots[t - tick], t); t++ }
                            if (total >= limit) continue
                            val arrival = Arrival(to, then, total, from, stroll.at(tick))
                            if (then > end) winner = arrival to total else next[cell] = arrival
                        }
                        cost += off(steps[at], tick)
                        if (tick == end && cost < winner.second) winner = from to cost
                    }
                }
                table = next
            }
            val moves = winner.first.moves()
            val seat = Seat("", emptyList(), named.first(), moves)
            return (moves + acts.filter { seat.whereAt(it.at).metersTo(it.spot) <= Seat.CLOSE }.map { use(it) }).sortedBy { it.at }
        }

        /**
         * Whether there is time to say it right before [tick] and after the order at second [last].
         * The plan for the start is on the phone, and nobody has to say it.
         */
        private fun canBeSaid(stroll: Stroll, tick: Int, last: Double): Boolean {
            val until = tick.toDouble() / TICKS
            val from = until - stroll.words
            return tick == 0 || from >= last && busy.none { from < it.until + Voice.BREATH && it.from < until + Voice.BREATH }
        }

        /** How far off somebody is who is at [spot], and much more if they should be using something elsewhere at this moment. */
        private fun off(spot: Spot, tick: Int): Double =
            spot.metersTo(real[tick]) + MISSED * (due[tick]?.count { it.spot.metersTo(spot) > Seat.CLOSE } ?: 0)
    }

    private companion object {
        /** Ticks in a second. */
        const val TICKS = 2

        /** Meters. A player who strays less than this from a steady walk has not turned. */
        const val LOOSE = 1.5

        /** Two abilities of one seat are at least this many seconds apart. */
        const val APART = 2.0

        /** Meters. A shorter walk is not worth an order. */
        const val SHORT = 3.0

        /** Meters. Nobody gets farther than this in half a minute. */
        const val FAR = 200.0

        /** One order more has to bring them closer to the player by this many meters, times seconds. */
        const val WORTH = 20.0

        /** More than being off by any distance for the whole round. */
        const val MISSED = 100_000.0

        fun ticks(seconds: Double): Int = ceil(seconds * TICKS - 1e-9).toInt()
    }
}

/**
 * The shortest ways between places where a player was, along the way they went. Loops are cut where they cross their own
 * path. So every way is one that somebody has walked.
 *
 * @param floor goes around the corners that lie between one second and the next. Without it, nobody knows of any walls.
 */
internal class Paths(private val steps: List<Spot>, private val floor: Floor? = null) {
    private val n = steps.size

    /** From each second to the next. Null where nobody can walk, only an agent who jumps or teleports. */
    private val legs = steps.zipWithNext { a, b -> if (floor == null) Way(listOf(a, b)) else floor.walk(a, b) }

    private val meters = Array(n) { a ->
        DoubleArray(n) { b ->
            when {
                a == b -> 0.0
                b == a + 1 -> legs[a]?.meters ?: Double.MAX_VALUE
                steps[a].isWithin(SAME, steps[b]) && isFree(steps[a], steps[b]) -> steps[a].metersTo(steps[b])
                else -> Double.MAX_VALUE
            }
        }
    }
    private val via = Array(n) { IntArray(n) { it } }

    init {
        for (k in 0 until n) for (a in 0 until n) if (meters[a][k] < Double.MAX_VALUE) for (b in 0 until n) if (meters[k][b] < Double.MAX_VALUE) {
            val detour = meters[a][k] + meters[k][b]
            if (detour < meters[a][b] - 1e-9) { meters[a][b] = detour; via[a][b] = via[a][k] }
        }
    }

    private fun isFree(a: Spot, b: Spot) = floor?.sees(a, b) != false

    /** [Double.MAX_VALUE] when there is no way. */
    fun meters(from: Int, to: Int): Double = meters[from][to]

    fun way(from: Int, to: Int): Way {
        val corners = arrayListOf(steps[from])
        var at = from
        while (at != to) {
            val next = via[at][to]
            if (next == at + 1) corners += checkNotNull(legs[at]).corners.drop(1) else corners += steps[next]
            at = next
        }
        // Whoever waited for a while is in the same place for many seconds.
        return Way(corners.filterIndexed { i, c -> i == 0 || c != corners[i - 1] }).straightened(TOLERANCE, ::isFree)
    }

    private companion object {
        /** Meters. Two sightings this close are the same place. */
        const val SAME = 1.5

        /** Meters. Corners smaller than this are somebody dodging, not a way around something. */
        const val TOLERANCE = 0.4
    }
}

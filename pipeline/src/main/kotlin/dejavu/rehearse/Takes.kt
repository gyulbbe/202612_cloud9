package dejavu.rehearse

import dejavu.maps.Kit
import dejavu.model.Cast
import dejavu.model.Point
import dejavu.model.Round
import dejavu.model.Track
import dejavu.rehearsal.Act
import dejavu.rehearsal.Floor
import dejavu.rehearsal.Seat
import dejavu.rehearsal.Spot
import dejavu.rehearsal.Take
import kotlin.math.atan2
import kotlin.math.roundToInt

/** What a stand-in has to know about a round that was played: where a player went, and what they used. */
object Takes {
    /** Meters per second. Whoever would have to be faster than this has jumped, dashed or teleported. */
    private const val FASTEST = 8.0

    /**
     * Null when the feed does not say where they were.
     *
     * @param floor leads them around the walls between two places where the feed shows them. Without it, they walk straight.
     */
    fun of(round: Round, slot: Int, floor: Floor? = null): Take? {
        val steps = ArrayList<Spot>()
        for (t in 0..minOf(round.end, Seat.ENDS.toFloat()).toInt()) {
            if (!round.track.isAlive(t, slot)) break
            steps += round.track.at(t, slot)?.spot ?: steps.lastOrNull() ?: return null
        }
        if (steps.isEmpty()) return null
        if (floor != null) goAround(round.track, slot, steps, floor)
        return Take(round.players[slot].agent, steps, uses(round, slot).map(::act))
    }

    /** The feed can be silent for seconds, and the track then runs straight ahead, even through a wall. Nobody walks like that. */
    private fun goAround(track: Track, slot: Int, steps: MutableList<Spot>, floor: Floor) {
        fun shown(t: Int) = track.isSighted(t, slot)
        var t = 0
        while (t < steps.size) {
            if (shown(t)) { t++; continue }
            val from = (t - 1 downTo Track.FIRST).firstOrNull(::shown)
            val to = (t until track.seconds + Track.FIRST).firstOrNull(::shown)
            if (from == null || to == null) return
            val (a, b) = listOf(from, to).map { checkNotNull(track.at(it, slot)).spot }
            if (!floor.sees(a, b)) floor.walk(a, b)?.takeIf { it.meters <= FASTEST * (to - from) }?.let { way ->
                for (s in t until minOf(to, steps.size)) steps[s] = way.after(way.meters * (s - from) / (to - from))
            }
            t = to
        }
    }

    /** Utility the other side gets to feel in the first half minute. What was picked up again before the start does not count. */
    fun uses(round: Round, slot: Int): List<Cast> {
        val all = round.casts.filter { it.slot == slot && it.time <= minOf(round.end, Seat.ENDS.toFloat()) && Kit.isPositional(it.ability) }
        val (before, during) = all.partition { it.time < 0 }
        val out = before.groupBy { it.ability }.values.flatMap { same -> Kit.ability(same.first().ability).carries.let { if (it == 0) same else same.takeLast(it) } }
        return out.sortedBy { it.time } + during
    }

    private fun act(c: Cast) = Act(c.time.toDouble(), c.ability, c.at.spot, c.aim?.takeIf { Kit.isAimed(c.ability) }?.degrees)

    /** Clockwise from the right of the map, as on the screen. */
    private val Point.degrees: Int get() = Math.toDegrees(atan2(-x.toDouble(), y.toDouble())).roundToInt()
}

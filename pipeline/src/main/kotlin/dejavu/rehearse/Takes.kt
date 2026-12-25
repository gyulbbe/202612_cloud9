package dejavu.rehearse

import dejavu.maps.Kit
import dejavu.maps.MapSheet
import dejavu.maps.screenX
import dejavu.maps.screenY
import dejavu.model.Cast
import dejavu.model.Point
import dejavu.model.Round
import dejavu.rehearsal.Act
import dejavu.rehearsal.Place
import dejavu.rehearsal.Seat
import dejavu.rehearsal.Spot
import dejavu.rehearsal.Take
import kotlin.math.atan2
import kotlin.math.roundToInt

/** What a stand-in has to know about a round that was played: where a player went, and what they used. */
object Takes {
    /** Null when the feed does not say where they were. */
    fun of(round: Round, slot: Int): Take? {
        val steps = ArrayList<Spot>()
        for (t in 0..minOf(round.end, Seat.ENDS.toFloat()).toInt()) {
            if (!round.track.isAlive(t, slot)) break
            steps += round.track.at(t, slot)?.spot ?: steps.lastOrNull() ?: return null
        }
        if (steps.isEmpty()) return null
        return Take(round.players[slot].agent, steps, uses(round, slot).map(::act))
    }

    /** Utility the other side gets to feel in the first half minute. What was picked up again before the start does not count. */
    fun uses(round: Round, slot: Int): List<Cast> {
        val all = round.casts.filter { it.slot == slot && it.time <= minOf(round.end, Seat.ENDS.toFloat()) && Kit.isPositional(it.ability) }
        val (before, during) = all.partition { it.time < 0 }
        val out = before.groupBy { it.ability }.values.flatMap { same -> Kit.ability(same.first().ability).carries.let { if (it == 0) same else same.takeLast(it) } }
        return out.sortedBy { it.time } + during
    }

    fun places(sheet: MapSheet): List<Place> = sheet.callouts.map { Place(it.label, it.at.spot) }

    private fun act(c: Cast) = Act(c.time.toDouble(), c.ability, c.at.spot, c.aim?.takeIf { Kit.isAimed(c.ability) }?.degrees)

    val Point.spot: Spot get() = Spot(screenX, screenY)

    /** Clockwise from the right of the map, as on the screen. */
    private val Point.degrees: Int get() = Math.toDegrees(atan2(-x.toDouble(), y.toDouble())).roundToInt()
}

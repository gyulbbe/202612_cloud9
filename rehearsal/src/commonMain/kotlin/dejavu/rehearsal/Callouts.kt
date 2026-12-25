package dejavu.rehearsal

import dejavu.rehearsal.Floor.Companion.CELL
import dejavu.rehearsal.Floor.Companion.SQRT2

/**
 * The names that players have for the places of a map.
 *
 * A spot belongs to the callout that is closest on foot. The one that is closest in a straight line can lie behind a
 * wall, and whoever is sent there stands in the wrong room. Between two rooms, it is the one that can be seen from there.
 *
 * @param floor where people can walk. Without it, the closest in a straight line has to do.
 */
public class Callouts(public val places: List<Place>, public val floor: Floor? = null) {
    private val rooms = Rooms(places.map { it.spot }, floor)

    /** [spot] with the name that a player would use for it. */
    public fun at(spot: Spot): Place = Place(places[rooms.of(spot)].name, spot)

    /** How to tell somebody at [from] to go to [to] when both have the same name: by the next callout on that side. */
    public fun towards(from: Spot, to: Spot): String {
        val here = at(from).name
        val ahead = places.filter { it.name != here }.map { it to turn(from.degreesTo(to), from.degreesTo(it.spot)) }
        return (ahead.filter { it.second <= STRAIGHT }.minByOrNull { it.first.spot.metersTo(from) } ?: ahead.minBy { it.second }).first.name
    }

    private companion object {
        /** Degrees. A callout within this angle lies "that way". */
        const val STRAIGHT = 30.0
    }
}

/** Cuts a map into rooms, one around each of [places]. */
private class Rooms(places: List<Spot>, private val floor: Floor?) {
    private val left = minOf(places.minOf { it.x }, floor?.left ?: Int.MAX_VALUE)
    private val top = minOf(places.minOf { it.y }, floor?.top ?: Int.MAX_VALUE)
    private val width = (maxOf(places.maxOf { it.x }, floor?.run { left + width * CELL } ?: Int.MIN_VALUE) - left) / CELL + 1
    private val height = (maxOf(places.maxOf { it.y }, floor?.run { top + height * CELL } ?: Int.MIN_VALUE) - top) / CELL + 1
    private val open = BooleanArray(width * height) { floor?.isOpen(middle(it)) ?: true }
    private val room = IntArray(width * height)

    init {
        // The middle of a place can be a crate. Far away from any floor, it stays where it is.
        val doors = places.map { place -> floor?.nearest(place)?.takeIf { it.metersTo(place) <= BESIDE } ?: place }
        val ways = doors.map(::ways)
        for (cell in room.indices) {
            val here = middle(cell)
            val closest = ways.minOf { it[cell] }
            room[cell] = places.indices.filter { ways[it][cell] <= closest * UNSEEN }
                .minBy { ways[it][cell] * if (open[cell] && floor?.sees(here, doors[it]) != false) 1f else UNSEEN }
        }
    }

    fun of(spot: Spot): Int = room[cell(spot)]

    /** How far it is on foot from [start] to every square, in squares. */
    private fun ways(start: Spot): FloatArray {
        val cost = FloatArray(open.size) { Float.MAX_VALUE }
        val queue = Queue()
        cost[cell(start)] = 0f
        queue.add(cell(start), 0.0)
        while (true) {
            val here = queue.poll()
            if (here < 0) return cost
            val x = here % width
            val y = here / width
            for (dy in -1..1) for (dx in -1..1) {
                if (dx == 0 && dy == 0 || x + dx !in 0 until width || y + dy !in 0 until height) continue
                val next = here + dy * width + dx
                val total = cost[here] + (if (dx == 0 || dy == 0) 1f else SQRT2.toFloat()) * if (open[here] && open[next]) 1f else WALL
                if (total < cost[next] - 1e-3f) {
                    cost[next] = total
                    queue.add(next, total.toDouble())
                }
            }
        }
    }

    private fun middle(cell: Int) = Spot(left + cell % width * CELL + CELL / 2, top + cell / width * CELL + CELL / 2)
    private fun cell(spot: Spot) = ((spot.y - top) / CELL).coerceIn(0, height - 1) * width + ((spot.x - left) / CELL).coerceIn(0, width - 1)

    private companion object {
        /** How much longer the way through a wall counts. A thin one is as good as twenty meters. */
        const val WALL = 30f

        /** How much longer the way to a place counts that cannot be seen from there. */
        const val UNSEEN = 1.3f

        /** Meters. */
        const val BESIDE = 10.0
    }
}

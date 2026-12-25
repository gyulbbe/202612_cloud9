package dejavu.rehearsal

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.hypot
import kotlin.math.roundToInt

/** A place on the floor in centimeters, turned the way the minimap shows it: [x] to the right, [y] down. */
public data class Spot(val x: Int, val y: Int) {
    public fun metersTo(other: Spot): Double = hypot((x - other.x).toDouble(), (y - other.y).toDouble()) / 100

    /** The same as comparing [metersTo], but many times faster. */
    public fun isWithin(meters: Double, other: Spot): Boolean {
        val dx = (x - other.x).toDouble()
        val dy = (y - other.y).toDouble()
        return dx * dx + dy * dy <= meters * meters * 10_000
    }

    /** Which way [other] lies from here, in degrees clockwise from the right of the map. */
    public fun degreesTo(other: Spot): Double = atan2((other.y - y).toDouble(), (other.x - x).toDouble()) * 180 / PI

    /** The place that lies [share] of the way from here to [other]. */
    public fun towards(other: Spot, share: Double): Spot =
        Spot((x + (other.x - x) * share).roundToInt(), (y + (other.y - y) * share).roundToInt())
}

/** A line to walk along, corner by corner. */
public class Way(public val corners: List<Spot>) {
    init {
        require(corners.isNotEmpty()) { "a way needs at least the place where it begins" }
    }

    public val meters: Double = corners.zipWithNext { a, b -> a.metersTo(b) }.sum()

    /** Where somebody is who has walked this far. */
    public fun after(meters: Double): Spot {
        var left = meters
        for ((a, b) in corners.zipWithNext()) {
            if (left <= 0) return a
            val leg = a.metersTo(b)
            if (left < leg) return a.towards(b, left / leg)
            left -= leg
        }
        return corners.last()
    }

    /**
     * The same way without the corners that lie within [tolerance] meters of a straight line (Douglas-Peucker).
     *
     * @param isFree whether somebody can walk straight from one corner to another
     */
    public fun straightened(tolerance: Double, isFree: (Spot, Spot) -> Boolean = { _, _ -> true }): Way {
        fun straighten(line: List<Spot>): List<Spot> {
            if (line.size < 3) return line
            val far = (1 until line.lastIndex).maxBy { line[it].metersToLine(line.first(), line.last()) }
            if (line[far].metersToLine(line.first(), line.last()) <= tolerance && isFree(line.first(), line.last())) return listOf(line.first(), line.last())
            return straighten(line.subList(0, far + 1)).dropLast(1) + straighten(line.subList(far, line.size))
        }
        return Way(straighten(corners))
    }
}

/** How far two directions are apart, 0 to 180. */
internal fun turn(a: Double, b: Double): Double = abs((a - b + 540) % 360 - 180)

/** How far this place is from the closest point between [a] and [b]. */
internal fun Spot.metersToLine(a: Spot, b: Spot): Double {
    val dx = (b.x - a.x).toDouble()
    val dy = (b.y - a.y).toDouble()
    val square = dx * dx + dy * dy
    val share = if (square == 0.0) 0.0 else (((x - a.x) * dx + (y - a.y) * dy) / square).coerceIn(0.0, 1.0)
    return hypot(x - (a.x + share * dx), y - (a.y + share * dy)) / 100
}

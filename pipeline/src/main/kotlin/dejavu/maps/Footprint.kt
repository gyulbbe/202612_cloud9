package dejavu.maps

import dejavu.habit.Clip
import dejavu.model.Point
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * A floor plan drawn by the players themselves.
 *
 * Nobody hands us a picture of the map, and we do not need one: where ten players walked for forty thousand rounds is
 * floor, where nobody ever stood is wall. The result is a set of outlines, one per traffic level.
 */
class Footprint private constructor(private val x0: Float, private val y0: Float, private val width: Int, private val height: Int, private val density: FloatArray) {

    private val surroundings: FloatArray by lazy { blur(density, width, height, 6.0) }

    /**
     * The walls: outlines of everywhere that saw at least [visits] visits per square meter.
     *
     * Next to a busy corridor the bar is higher, because more stray sightings end up in its walls. Blurring the yes/no
     * picture afterward takes off whiskers narrower than a player and leaves every corridor open.
     */
    fun walls(visits: Double): List<List<Point>> {
        val level = perCell(visits)
        val floor = FloatArray(density.size) { if (density[it] >= max(level, 0.3f * surroundings[it])) 1f else 0f }
        return outline(blur(floor, width, height, 2.4), 0.5f, island = 80.0)
    }

    /** Outlines of everywhere that saw at least [visits] visits per square meter. */
    fun traffic(visits: Double): List<List<Point>> = outline(density, perCell(visits), island = 6.0)

    private fun perCell(visits: Double) = (visits * CELL * CELL / 10_000).toFloat()

    /** Closed rings in game units, leaving out holes of a few square meters and islands smaller than [island] square meters. */
    private fun outline(field: FloatArray, level: Float, island: Double): List<List<Point>> {
        val rings = Contour(width, height, field, level).rings()
            .map { ring -> ring.map { Point(x0 + (it.x + 0.5f) * CELL, y0 + (it.y + 0.5f) * CELL) } }
        return rings.filter { ring ->
            // Land runs anticlockwise and holes run clockwise.
            val meters = area(ring) / 10_000
            if (meters > 0) meters >= island else -meters >= HOLE
        }.map { simplify(smooth(smooth(it)), 9f) }
    }

    /** Visits per square meter that the busiest [share] of the floor exceeds. */
    fun busiest(share: Double, floor: Double): Double {
        val perMeter = 10_000 / (CELL * CELL)
        val used = density.filter { it * perMeter >= floor }.sorted()
        return used[((1 - share) * (used.size - 1)).toInt()].toDouble() * perMeter
    }

    companion object {
        /** Cells of a quarter of a meter. */
        const val CELL = 25f

        /** Square meters. Smaller gaps are crates people jump over, not walls. */
        private const val HOLE = 6.0

        /** Positions outside of this are players parked under the map by the game. */
        private const val LIMIT = 20_000f

        fun of(clips: List<Clip>): Footprint {
            val xs = ArrayList<Float>()
            for (c in clips.filterIndexed { i, _ -> i % 7 == 0 }) for (s in 0 until 10) c.round.track.at(5, s)?.let { if (inside(it)) { xs += it.x } }
            check(xs.isNotEmpty()) { "no positions to draw a map from" }
            var minX = Float.MAX_VALUE; var minY = Float.MAX_VALUE; var maxX = -Float.MAX_VALUE; var maxY = -Float.MAX_VALUE
            positions(clips) { p -> minX = minOf(minX, p.x); maxX = maxOf(maxX, p.x); minY = minOf(minY, p.y); maxY = maxOf(maxY, p.y) }
            val x0 = minX - MARGIN; val y0 = minY - MARGIN
            val w = ((maxX + MARGIN - x0) / CELL).toInt() + 1
            val h = ((maxY + MARGIN - y0) / CELL).toInt() + 1
            val count = FloatArray(w * h)
            positions(clips) { p -> count[((p.y - y0) / CELL).toInt() * w + ((p.x - x0) / CELL).toInt()] += 1f }
            // A crowd in one corner must not blur into the wall next to it.
            val crowd = clips.size / 100f + 4
            for (i in count.indices) count[i] = minOf(count[i], crowd)
            // The less film we have, the more a single visit has to stand for its surroundings.
            return Footprint(x0, y0, w, h, blur(count, w, h, if (clips.size > 1000) 1.2 else 2.4))
        }

        private const val MARGIN = 200f

        private inline fun positions(clips: List<Clip>, use: (Point) -> Unit) {
            for (c in clips) for (t in 0..minOf(c.round.end.toInt(), 139)) for (s in 0 until 10) {
                if (c.round.track.isAlive(t, s)) c.round.track.at(t, s)?.let { if (inside(it)) use(it) }
            }
        }

        private fun inside(p: Point) = abs(p.x) < LIMIT && abs(p.y) < LIMIT

        private fun blur(a: FloatArray, w: Int, h: Int, sigma: Double): FloatArray {
            val r = (3 * sigma).roundToInt()
            val k = DoubleArray(2 * r + 1) { exp(-((it - r) * (it - r)) / (2 * sigma * sigma)) }.let { k -> val s = k.sum(); FloatArray(k.size) { (k[it] / s).toFloat() } }
            fun pass(from: FloatArray, step: Int, along: Int, lines: Int, jump: Int): FloatArray {
                val to = FloatArray(from.size)
                for (l in 0 until lines) for (i in 0 until along) {
                    var v = 0f
                    for (d in -r..r) { val j = i + d; if (j in 0 until along) v += from[l * jump + j * step] * k[d + r] }
                    to[l * jump + i * step] = v
                }
                return to
            }
            return pass(pass(a, 1, w, h, w), w, h, w, 1)
        }

        /** Averages every point with its neighbors, which takes out the jitter of single sightings. */
        private fun smooth(ring: List<Point>): List<Point> = List(ring.size) { i ->
            var x = 0f
            var y = 0f
            for (d in -2..2) { val p = ring[(i + d + ring.size) % ring.size]; x += p.x; y += p.y }
            Point(x / 5, y / 5)
        }

        internal fun area(ring: List<Point>): Double {
            var a = 0.0
            for (i in ring.indices) { val p = ring[i]; val q = ring[(i + 1) % ring.size]; a += p.x.toDouble() * q.y - q.x.toDouble() * p.y }
            return a / 2
        }

        /** Drops points that lie within [tolerance] of a straight line (Douglas-Peucker on a closed ring). */
        internal fun simplify(ring: List<Point>, tolerance: Float): List<Point> {
            if (ring.size < 8) return ring
            val far = ring.indices.maxBy { ring[it].distanceTo(ring[0]) }
            return half(ring.subList(0, far + 1), tolerance).dropLast(1) + half(ring.subList(far, ring.size) + ring[0], tolerance).dropLast(1)
        }

        private fun half(line: List<Point>, tolerance: Float): List<Point> {
            if (line.size < 3) return line
            val a = line.first(); val b = line.last()
            val length = max(hypot(b.x - a.x, b.y - a.y), 1e-3f)
            var worst = 0f; var at = 0
            for (i in 1 until line.size - 1) {
                val d = abs((b.x - a.x) * (a.y - line[i].y) - (a.x - line[i].x) * (b.y - a.y)) / length
                if (d > worst) { worst = d; at = i }
            }
            if (worst <= tolerance) return listOf(a, b)
            return half(line.subList(0, at + 1), tolerance).dropLast(1) + half(line.subList(at, line.size), tolerance)
        }
    }
}

/** Marching squares: walks along the border between cells above and below [level]. */
private class Contour(private val w: Int, private val h: Int, private val v: FloatArray, private val level: Float) {
    private fun at(x: Int, y: Int) = if (x in 0 until w && y in 0 until h) v[y * w + x] else 0f

    /** Point where the border crosses the edge between two neighboring cells. */
    private fun cross(x1: Int, y1: Int, x2: Int, y2: Int): Point {
        val a = at(x1, y1); val b = at(x2, y2)
        val t = if (a == b) 0.5f else ((level - a) / (b - a)).coerceIn(0f, 1f)
        return Point(x1 + t * (x2 - x1), y1 + t * (y2 - y1))
    }

    fun rings(): List<List<Point>> {
        // Every segment runs with the high ground on its left, so segments chain up by their end points.
        val next = HashMap<Long, MutableList<Pair<Long, Point>>>()
        fun edge(x: Int, y: Int, side: Int): Long = when (side) { // 0 bottom, 1 right, 2 top, 3 left of the square (x, y)
            0 -> key(x, y, 0); 1 -> key(x + 1, y, 1); 2 -> key(x, y + 1, 0); else -> key(x, y, 1)
        }
        fun point(x: Int, y: Int, side: Int): Point = when (side) {
            0 -> cross(x, y, x + 1, y); 1 -> cross(x + 1, y, x + 1, y + 1); 2 -> cross(x, y + 1, x + 1, y + 1); else -> cross(x, y, x, y + 1)
        }
        fun add(x: Int, y: Int, from: Int, to: Int) { next.getOrPut(edge(x, y, from)) { ArrayList(1) } += edge(x, y, to) to point(x, y, to) }
        for (y in -1 until h) for (x in -1 until w) {
            val c = (if (at(x, y) >= level) 1 else 0) or (if (at(x + 1, y) >= level) 2 else 0) or
                (if (at(x + 1, y + 1) >= level) 4 else 0) or (if (at(x, y + 1) >= level) 8 else 0)
            when (c) {
                1 -> add(x, y, 0, 3); 2 -> add(x, y, 1, 0); 3 -> add(x, y, 1, 3); 4 -> add(x, y, 2, 1)
                5 -> { add(x, y, 0, 3); add(x, y, 2, 1) }
                6 -> add(x, y, 2, 0); 7 -> add(x, y, 2, 3); 8 -> add(x, y, 3, 2); 9 -> add(x, y, 0, 2)
                10 -> { add(x, y, 1, 0); add(x, y, 3, 2) }
                11 -> add(x, y, 1, 2); 12 -> add(x, y, 3, 1); 13 -> add(x, y, 0, 1); 14 -> add(x, y, 3, 0)
            }
        }
        val rings = ArrayList<List<Point>>()
        while (next.isNotEmpty()) {
            val start = next.keys.first()
            var here = start
            val ring = ArrayList<Point>()
            do {
                val out = next[here] ?: break
                val (to, p) = out.removeAt(out.size - 1)
                if (out.isEmpty()) next.remove(here)
                ring += p
                here = to
            } while (here != start)
            if (ring.size >= 4) rings += ring
        }
        return rings
    }

    private fun key(x: Int, y: Int, axis: Int): Long = ((x + 1).toLong() shl 33) or ((y + 1).toLong() shl 1) or axis.toLong()
}

package dejavu.maps

import dejavu.model.Point
import dejavu.model.Round
import dejavu.model.Track
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * A floor plan drawn by the players themselves.
 *
 * Nobody hands us a picture of the map, and we do not need one: where ten players walked for forty thousand rounds is
 * floor, where nobody ever stood is wall. Only places where the feed shows somebody count. The straight line between two
 * of them often cuts a corner through a wall.
 */
class Footprint private constructor(val rounds: Int, private val x0: Float, private val y0: Float, private val width: Int, private val height: Int, private val sightings: FloatArray) {

    /**
     * The walls: outlines of everything that is floor.
     *
     * A gap is a wall when chance does not explain it: with as many people around as there are, somebody should have
     * stood in it. Between two busy rooms half a meter is enough to tell, in a corner of a spawn it takes two.
     */
    val walls: List<List<Point>> by lazy {
        val empty = distances()
        val inside = blur(FloatArray(empty.size) { if (empty[it] <= 2) 1f else 0f }, width, height, 6.0)
        val seen = blur(FloatArray(empty.size) { if (empty[it] == 0f) 1f else 0f }, width, height, 6.0)
        val floor = FloatArray(empty.size) {
            val expected = seen[it] / max(inside[it], 0.01f) * PI * empty[it] * empty[it]
            if (empty[it] <= widest && expected < surprising) 1f else 0f
        }
        outline(blur(floor, width, height, 0.7), 0.5f, island = 80.0)
    }

    /** Cells. A gap wider than two of these is a wall, however few people come by. */
    private val widest = if (rounds < FEW) 8f else 5f

    /** Sightings that should be in a gap and are not. In a handful of matches the same people go the same ways, so it takes more. */
    private val surprising = if (rounds < FEW) 40.0 else 5.0

    /** How many cells away the closest sighting is, for every cell. Whatever is farther than [widest] is all the same. */
    private fun distances(): FloatArray {
        val reach = widest.toInt()
        val around = (-reach..reach).flatMap { dy -> (-reach..reach).map { dx -> Triple(dx, dy, hypot(dx.toFloat(), dy.toFloat())) } }.filter { it.third <= widest }.sortedBy { it.third }
        return FloatArray(sightings.size) { i ->
            around.firstOrNull { (dx, dy) ->
                val x = i % width + dx
                val y = i / width + dy
                x in 0 until width && y in 0 until height && sightings[y * width + x] > 0
            }?.third ?: Float.MAX_VALUE
        }
    }

    /** Outlines of the busiest [share] of the floor. */
    fun busiest(share: Double): List<List<Point>> {
        // A crowd in one corner must not blur into the wall next to it.
        val crowd = rounds / 100f + 4
        val traffic = blur(FloatArray(sightings.size) { minOf(sightings[it], crowd) }, width, height, if (rounds > 1_000) 2.0 else 3.0)
        val used = traffic.filter { it > 0.02f }.sorted()
        return outline(traffic, used[((1 - share) * (used.size - 1)).toInt()], island = 6.0)
    }

    /** Closed rings in game units, leaving out holes of a few square meters and islands smaller than [island] square meters. */
    private fun outline(field: FloatArray, level: Float, island: Double): List<List<Point>> {
        val rings = Contour(width, height, field, level).rings()
            .map { ring -> ring.map { Point(x0 + (it.x + 0.5f) * CELL, y0 + (it.y + 0.5f) * CELL) } }
        return rings.filter { ring ->
            // Land runs anticlockwise and holes run clockwise.
            val meters = area(ring) / 10_000
            if (meters > 0) meters >= island else -meters >= HOLE
        }.map { simplify(it, 20f) }
    }

    companion object {
        /** Cells of a quarter of a meter. */
        const val CELL = 25f

        /** Rounds. A new map has hardly any film yet. */
        private const val FEW = 300

        /** Square meters. Smaller gaps are crates people jump over, not walls. */
        private const val HOLE = 2.0

        /** Positions outside of this are players parked under the map by the game. */
        private const val LIMIT = 20_000f

        fun of(rounds: List<Round>): Footprint {
            var minX = Float.MAX_VALUE; var minY = Float.MAX_VALUE; var maxX = -Float.MAX_VALUE; var maxY = -Float.MAX_VALUE
            sightings(rounds) { p -> minX = minOf(minX, p.x); maxX = maxOf(maxX, p.x); minY = minOf(minY, p.y); maxY = maxOf(maxY, p.y) }
            check(minX <= maxX) { "no positions to draw a map from" }
            val x0 = minX - MARGIN; val y0 = minY - MARGIN
            val w = ((maxX + MARGIN - x0) / CELL).toInt() + 1
            val h = ((maxY + MARGIN - y0) / CELL).toInt() + 1
            val count = FloatArray(w * h)
            sightings(rounds) { p -> count[((p.y - y0) / CELL).toInt() * w + ((p.x - x0) / CELL).toInt()] += 1f }
            return Footprint(rounds.size, x0, y0, w, h, count)
        }

        private const val MARGIN = 200f

        private inline fun sightings(rounds: List<Round>, use: (Point) -> Unit) {
            for (r in rounds) for (t in Track.FIRST..minOf(r.end.toInt(), 139)) for (s in 0 until 10) {
                if (r.track.isAlive(t, s) && r.track.isSighted(t, s)) r.track.at(t, s)?.let { if (inside(it)) use(it) }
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

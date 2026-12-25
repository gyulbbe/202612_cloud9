package dejavu.rehearsal

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Where people can walk on a map: the drawn floor plan, cut into squares of a quarter of a meter.
 *
 * It is flat. A ledge that people can only jump down from looks like floor in both directions.
 */
public class Floor private constructor(internal val left: Int, internal val top: Int, internal val width: Int, internal val height: Int, private val open: BooleanArray) {

    public fun isOpen(spot: Spot): Boolean = cell(spot).let { it >= 0 && open[it] }

    /** The closest place to [spot] where somebody can stand. */
    public fun nearest(spot: Spot): Spot {
        if (isOpen(spot)) return spot
        // Look around in a square, and in a larger one until there is something. In its corners, it is farther than to its sides.
        var reach = 4
        while (true) {
            val found = around(spot, reach).minByOrNull { it.metersTo(spot) }
            if (found != null && found.isWithin(reach * CELL / 100.0, spot) || reach > width + height) return checkNotNull(found) { "there is no floor" }
            reach *= 2
        }
    }

    /** The middles of all open squares up to [reach] squares to the left, to the right, above and below. */
    private fun around(spot: Spot, reach: Int): List<Spot> {
        val column = ((spot.x - left).floorDiv(CELL)).coerceIn(0, width - 1)
        val row = ((spot.y - top).floorDiv(CELL)).coerceIn(0, height - 1)
        return buildList {
            for (y in max(0, row - reach)..min(height - 1, row + reach)) for (x in max(0, column - reach)..min(width - 1, column + reach)) if (isOpen(x, y)) add(middle(y * width + x))
        }
    }

    /** Whether somebody at [from] could see [to], if nothing but walls was in the way. */
    public fun sees(from: Spot, to: Spot): Boolean {
        val steps = max(1, (from.metersTo(to) * 8).toInt())
        return (0..steps).all { isOpen(from.towards(to, it.toDouble() / steps)) }
    }

    /** The outline of everything that somebody at [from] could see, as far as [meters]: where [rays] looks around end, clockwise from the right. */
    public fun view(from: Spot, meters: Double, rays: Int = 360): List<Spot> = List(rays) { ray ->
        val angle = 2 * PI * ray / rays
        val stepX = cos(angle) * STEP
        val stepY = sin(angle) * STEP
        var steps = 0
        while ((steps + 1) * STEP <= meters * 100 && isOpen((from.x + stepX * (steps + 1) - left).toInt() / CELL, (from.y + stepY * (steps + 1) - top).toInt() / CELL)) steps++
        Spot((from.x + stepX * steps).roundToInt(), (from.y + stepY * steps).roundToInt())
    }

    /** The shortest way around the walls, or null if there is none. */
    public fun way(from: Spot, to: Spot): Way? {
        val (start, goal) = nearest(from) to nearest(to)
        // A way that leaves the box around both by this much is at least twice as long. So a shorter way inside it is the shortest.
        val around = max(NEAR, start.metersTo(goal))
        return way(start, goal, around)?.takeIf { it.meters <= 2 * around } ?: way(start, goal, EVERYWHERE)
    }

    /** The shortest of all ways that stay in the box around both, with [around] meters more on every side. */
    private fun way(from: Spot, to: Spot, around: Double): Way? {
        val (start, goal) = cell(from) to cell(to)
        val more = (around * 100 / CELL).toInt()
        val columns = max(0, min(start % width, goal % width) - more)..min(width - 1, max(start % width, goal % width) + more)
        val rows = max(0, min(start / width, goal / width) - more)..min(height - 1, max(start / width, goal / width) + more)
        val across = columns.last - columns.first + 1
        fun inBox(cell: Int) = (cell / width - rows.first) * across + cell % width - columns.first
        val cost = DoubleArray(across * (rows.last - rows.first + 1)) { Double.MAX_VALUE }
        val before = IntArray(cost.size) { -1 }
        val queue = Queue()
        cost[inBox(start)] = 0.0
        queue.add(start, 0.0)
        while (true) {
            val here = queue.poll()
            if (here < 0) return null
            if (here == goal) break
            val x = here % width
            val y = here / width
            for (dy in -1..1) for (dx in -1..1) {
                if (dx == 0 && dy == 0 || x + dx !in columns || y + dy !in rows || !isOpen(x + dx, y + dy)) continue
                // Nobody walks through the corner of a wall.
                if (dx != 0 && dy != 0 && !(isOpen(x + dx, y) && isOpen(x, y + dy))) continue
                val next = here + dy * width + dx
                val total = cost[inBox(here)] + if (dx == 0 || dy == 0) 1.0 else SQRT2
                if (total < cost[inBox(next)] - 1e-9) {
                    cost[inBox(next)] = total
                    before[inBox(next)] = here
                    queue.add(next, total + distance(next, goal))
                }
            }
        }
        val cells = generateSequence(goal) { before[inBox(it)].takeIf { b -> b >= 0 } }.toList().asReversed()
        return Way(pulled(listOf(from) + cells.drop(1).dropLast(1).map(::middle) + to))
    }

    /** Straight to [to] when nothing is in between, and the shortest way around the walls when something is. Null when there is no way. */
    public fun walk(from: Spot, to: Spot): Way? =
        if (sees(from, to)) Way(listOf(from, to)) else way(from, to)?.let { around -> Way((listOf(from) + around.corners + to).let { all -> all.filterIndexed { i, c -> i == 0 || c != all[i - 1] } }) }

    /** Pulls the rope tight: of corners that can see each other, whatever lies between them is not needed. */
    private fun pulled(corners: List<Spot>): List<Spot> {
        val out = arrayListOf(corners.first())
        var i = 0
        while (i < corners.lastIndex) {
            var next = i + 1
            while (next < corners.lastIndex && sees(corners[i], corners[next + 1])) next++
            out += corners[next]
            i = next
        }
        return out
    }

    private fun distance(a: Int, b: Int): Double {
        val dx = abs(a % width - b % width)
        val dy = abs(a / width - b / width)
        return max(dx, dy) + (SQRT2 - 1) * min(dx, dy)
    }

    private fun isOpen(x: Int, y: Int) = x in 0 until width && y in 0 until height && open[y * width + x]
    private fun middle(cell: Int) = Spot(left + cell % width * CELL + CELL / 2, top + cell / width * CELL + CELL / 2)
    private fun cell(spot: Spot): Int {
        val x = (spot.x - left).floorDiv(CELL)
        val y = (spot.y - top).floorDiv(CELL)
        return if (x in 0 until width && y in 0 until height) y * width + x else -1
    }

    public companion object {
        /** Centimeters. */
        public const val CELL: Int = 25
        private const val STEP = 12.5

        /** Meters. */
        private const val NEAR = 10.0
        private const val EVERYWHERE = 10_000.0
        internal val SQRT2: Double = sqrt(2.0)

        /**
         * Reads the outline of a floor plan the way the maps are stored: an SVG path of closed rings, each with one "M" for
         * its first corner and one "l" for the steps to all others.
         */
        public fun of(outline: String): Floor {
            val rings = outline.split('M').filter { it.isNotBlank() }.map { ring ->
                val (first, steps) = ring.trimEnd('z', ' ').split('l', limit = 2)
                val numbers = steps.trim().split(' ').map(String::toInt)
                var at = first.trim().split(' ').map(String::toInt).let { (x, y) -> Spot(x, y) }
                listOf(at) + numbers.chunked(2) { (dx, dy) -> Spot(at.x + dx, at.y + dy).also { at = it } }
            }
            return of(rings)
        }

        /** Whatever lies inside an odd number of [rings] is floor. */
        public fun of(rings: List<List<Spot>>): Floor {
            val all = rings.flatten()
            val left = all.minOf { it.x } - CELL
            val top = all.minOf { it.y } - CELL
            val width = (all.maxOf { it.x } - left) / CELL + 2
            val height = (all.maxOf { it.y } - top) / CELL + 2
            val open = BooleanArray(width * height)
            for (row in 0 until height) {
                val y = top + row * CELL + CELL / 2 + 0.5
                val crossings = rings.flatMap { ring ->
                    ring.indices.mapNotNull { i ->
                        val a = ring[i]
                        val b = ring[(i + 1) % ring.size]
                        if (a.y > y == b.y > y) null else a.x + (y - a.y) / (b.y - a.y) * (b.x - a.x)
                    }
                }.sorted()
                for ((from, to) in crossings.chunked(2).filter { it.size == 2 }.map { it[0] to it[1] }) {
                    for (column in 0 until width) if (left + column * CELL + CELL / 2.0 in from..to) open[row * width + column] = true
                }
            }
            return Floor(left, top, width, height, open)
        }
    }
}

/** The cheapest first. */
internal class Queue {
    private var cells = IntArray(1024)
    private var costs = DoubleArray(1024)
    private var size = 0

    fun add(cell: Int, cost: Double) {
        if (size == cells.size) { cells = cells.copyOf(size * 2); costs = costs.copyOf(size * 2) }
        var i = size++
        while (i > 0) {
            val parent = (i - 1) / 2
            if (costs[parent] <= cost) break
            cells[i] = cells[parent]; costs[i] = costs[parent]
            i = parent
        }
        cells[i] = cell; costs[i] = cost
    }

    /** -1 when there is nothing left. */
    fun poll(): Int {
        if (size == 0) return -1
        val first = cells[0]
        val cell = cells[--size]
        val cost = costs[size]
        var i = 0
        while (true) {
            var child = 2 * i + 1
            if (child >= size) break
            if (child + 1 < size && costs[child + 1] < costs[child]) child++
            if (cost <= costs[child]) break
            cells[i] = cells[child]; costs[i] = costs[child]
            i = child
        }
        cells[i] = cell; costs[i] = cost
        return first
    }
}

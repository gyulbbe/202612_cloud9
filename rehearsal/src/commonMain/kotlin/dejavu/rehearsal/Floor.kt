package dejavu.rehearsal

import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/**
 * Where people can walk on a map: the drawn floor plan, cut into squares of half a meter.
 *
 * It is flat. A ledge that people can only jump down from looks like floor in both directions.
 */
public class Floor private constructor(private val left: Int, private val top: Int, private val width: Int, private val height: Int, private val open: BooleanArray) {

    public fun isOpen(spot: Spot): Boolean = cell(spot).let { it >= 0 && open[it] }

    /** The closest place to [spot] where somebody can stand. */
    public fun nearest(spot: Spot): Spot =
        if (isOpen(spot)) spot else middle(open.indices.filter { open[it] }.minBy { middle(it).metersTo(spot) })

    /** Whether somebody at [from] could see [to], if nothing but walls was in the way. */
    public fun sees(from: Spot, to: Spot): Boolean {
        val steps = max(1, (from.metersTo(to) * 4).toInt())
        return (0..steps).all { isOpen(from.towards(to, it.toDouble() / steps)) }
    }

    /** The shortest way around the walls, or null if there is none. */
    public fun way(from: Spot, to: Spot): Way? {
        val start = cell(nearest(from))
        val goal = cell(nearest(to))
        val cost = DoubleArray(open.size) { Double.MAX_VALUE }
        val before = IntArray(open.size) { -1 }
        val queue = Queue()
        cost[start] = 0.0
        queue.add(start, 0.0)
        while (true) {
            val here = queue.poll()
            if (here < 0) return null
            if (here == goal) break
            val x = here % width
            val y = here / width
            for (dy in -1..1) for (dx in -1..1) {
                if (dx == 0 && dy == 0 || !isOpen(x + dx, y + dy)) continue
                // Nobody walks through the corner of a wall.
                if (dx != 0 && dy != 0 && !(isOpen(x + dx, y) && isOpen(x, y + dy))) continue
                val next = here + dy * width + dx
                val total = cost[here] + if (dx == 0 || dy == 0) 1.0 else SQRT2
                if (total < cost[next] - 1e-9) {
                    cost[next] = total
                    before[next] = here
                    queue.add(next, total + distance(next, goal))
                }
            }
        }
        val cells = generateSequence(goal) { before[it].takeIf { b -> b >= 0 } }.toList().asReversed()
        return Way(pulled(listOf(nearest(from)) + cells.drop(1).dropLast(1).map(::middle) + nearest(to)))
    }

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

    /** The cheapest first. */
    private class Queue {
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

    public companion object {
        /** Centimeters. */
        public const val CELL: Int = 50
        private val SQRT2 = sqrt(2.0)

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

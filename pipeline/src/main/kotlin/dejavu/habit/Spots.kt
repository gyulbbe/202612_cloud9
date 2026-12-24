package dejavu.habit

import dejavu.model.Point
import kotlin.math.floor

/** Places on a map where the same thing keeps happening, found from where it happened. */
class Spots(val centers: List<Point>, private val radius: Float) {
    /** Index of the spot that [p] belongs to, or -1 when it was a one-off. */
    fun of(p: Point): Int {
        var best = -1
        var distance = radius * REACH
        for (i in centers.indices) {
            val d = centers[i].distanceTo(p)
            if (d < distance) { distance = d; best = i }
        }
        return best
    }

    companion object {
        /** Setup utility goes to pixel-perfect positions; three meters separates one trip from the next. */
        const val RADIUS = 300f
        private const val REACH = 1.6f
        private const val BIN = 50f
        const val LIMIT = 60

        /**
         * Finds the densest spot, takes its points away, and repeats until what is left is noise.
         *
         * Unlike k-means there is no number of clusters to choose, and rare positions stay outside every spot instead of
         * dragging a center into a wall.
         */
        fun find(points: List<Point>, radius: Float = RADIUS, share: Double = 0.004, atLeast: Int = 12): Spots {
            val enough = maxOf(atLeast.toDouble(), share * points.size)
            val bins = HashMap<Long, MutableList<Point>>()
            for (p in points) bins.getOrPut(key(bin(p.x), bin(p.y))) { ArrayList() } += p
            val centers = ArrayList<Point>()
            val reach = (radius / BIN).toInt()
            val disc = buildList {
                for (dx in -reach..reach) for (dy in -reach..reach) if (dx * dx + dy * dy <= reach * reach) add(dx to dy)
            }
            val count = HashMap<Long, Int>(bins.size * 2)
            fun recount(k: Long) {
                val (x, y) = unkey(k)
                count[k] = disc.sumOf { (dx, dy) -> bins[key(x + dx, y + dy)]?.size ?: 0 }
            }
            bins.keys.forEach(::recount)
            while (centers.size < LIMIT) {
                // Ties are broken by position so that the same data always gives the same spots.
                val top = count.entries.maxWithOrNull(compareBy({ it.value }, { it.key })) ?: break
                if (top.value < enough) break
                val (x, y) = unkey(top.key)
                val members = disc.mapNotNull { (dx, dy) -> key(x + dx, y + dy).takeIf { bins.containsKey(it) } }
                var n = 0
                var sx = 0.0
                var sy = 0.0
                for (k in members) for (p in bins.getValue(k)) { n++; sx += p.x; sy += p.y }
                centers += Point((sx / n).toFloat(), (sy / n).toFloat())
                val touched = HashSet<Long>()
                for (k in members) {
                    bins.remove(k)
                    count.remove(k)
                    val (bx, by) = unkey(k)
                    for ((dx, dy) in disc) touched += key(bx + dx, by + dy)
                }
                for (k in touched) if (bins.containsKey(k)) recount(k)
            }
            return Spots(centers, radius)
        }

        private fun bin(v: Float): Int = floor(v / BIN).toInt()
        private fun key(x: Int, y: Int): Long = (x.toLong() shl 32) or (y.toLong() and 0xffffffffL)
        private fun unkey(k: Long): Pair<Int, Int> = (k shr 32).toInt() to k.toInt()
    }
}

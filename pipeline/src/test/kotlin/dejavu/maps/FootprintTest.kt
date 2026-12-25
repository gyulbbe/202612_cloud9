package dejavu.maps

import dejavu.World
import dejavu.model.Point
import dejavu.model.Round
import dejavu.model.Track
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class FootprintTest {
    /** Rounds in which ten people stand anywhere in a square room of 40 meters, except for where [wall] is. */
    private fun rounds(count: Int, wall: (Point) -> Boolean): List<Round> {
        val random = Random(2)
        fun somewhere(): Point {
            while (true) {
                val p = Point(random.nextFloat() * 4_000 - 2_000, random.nextFloat() * 4_000 - 2_000)
                if (!wall(p)) return p
            }
        }
        return List(count) { i -> World.round(i % 24 + 1, track = World.track { _, _ -> somewhere() }) }
    }

    /** Square meters inside each ring, the largest first. What is inside a wall counts less than nothing. */
    private fun sizes(rings: List<List<Point>>) = rings.map { Footprint.area(it) / 10_000 }.sortedDescending()

    @Test
    fun theFloorIsWherePeopleStoodAndTheWallIsWhereNobodyDid() {
        val (room, pillar) = sizes(Footprint.of(rounds(400) { abs(it.x) < 600 && abs(it.y) < 600 }).walls).also { assertEquals(2, it.size, "one outer wall and one pillar") }
        assertEquals(1_600.0, room, 60.0)
        assertEquals(-144.0, pillar, 20.0)
    }

    @Test
    fun aThinWallIsAWall() {
        // One meter between the closest two people on either side of it.
        val halves = sizes(Footprint.of(rounds(400) { abs(it.x) < 50 }).walls)
        assertEquals(2, halves.size, "$halves")
        halves.forEach { assertEquals(800.0, it, 20.0) }
    }

    @Test
    fun aGapThatChanceExplainsIsNoWall() {
        // A hundredth of the visits: there are holes of a meter everywhere.
        assertEquals(1, sizes(Footprint.of(rounds(4) { false }).walls).size)
    }

    @Test
    fun aGuessBetweenTwoSightingsDrawsNothing() {
        // Whoever runs around the corner of the wall is halfway through it in between.
        val honest = rounds(400) { abs(it.x) < 50 }
        val guessed = honest.map { r ->
            val all = ShortArray(146) { 0x3FF }
            val xy = ShortArray(146 * 20) { i -> if (i % 2 == 0) 0 else ((i * 37) % 4_000 - 2_000).toShort() }
            World.round(r.number, track = Track(146, xy, all, ShortArray(146), sighted = ShortArray(146)))
        }
        assertEquals(sizes(Footprint.of(honest).walls), sizes(Footprint.of(honest + guessed).walls))
    }

    @Test
    fun simplifyingKeepsTheCornersAndDropsTheRest() {
        val square = List(400) { i ->
            val along = (i % 100) * 10f
            when (i / 100) { 0 -> Point(along, 0f); 1 -> Point(1_000f, along); 2 -> Point(1_000f - along, 1_000f); else -> Point(0f, 1_000f - along) }
        }
        val simple = Footprint.simplify(square, 9f)
        assertTrue(simple.size in 4..5, "${simple.size} points left")
        assertEquals(1_000_000.0, Footprint.area(simple), 20_000.0)
        assertTrue(simple.any { hypot(it.x - 1_000, it.y - 1_000) < 10 })
    }
}

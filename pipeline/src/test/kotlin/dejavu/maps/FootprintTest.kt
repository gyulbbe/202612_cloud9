package dejavu.maps

import dejavu.World
import dejavu.habit.Film
import dejavu.model.Point
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class FootprintTest {
    @Test
    fun theFloorIsWherePeopleStoodAndTheWallIsWhereNobodyDid() {
        // A 40 m square room with a 12 m pillar in the middle.
        val random = Random(2)
        fun somewhere(): Point {
            while (true) {
                val p = Point(random.nextFloat() * 4_000 - 2_000, random.nextFloat() * 4_000 - 2_000)
                if (abs(p.x) > 600 || abs(p.y) > 600) return p
            }
        }
        val spots = List(60 * 10 * 40) { somewhere() }
        var next = 0
        val rounds = List(40 * 60) { i ->
            val here = List(10) { spots[(next++) % spots.size] }
            World.round(i % 24 + 1, track = World.still { here[it] })
        }
        val rings = Footprint.of(Film(rounds.chunked(24).mapIndexed { day, r -> World.series(day, r) }).clips).walls(1.5)
        assertEquals(2, rings.size, "one outer wall and one pillar")
        val (room, pillar) = rings.sortedByDescending { abs(Footprint.area(it)) }.map { Footprint.area(it) / 10_000 }
        assertTrue(room in 1_450.0..1_800.0, "the room is $room square meters")
        assertTrue(pillar in -160.0..-90.0, "the pillar is $pillar square meters")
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

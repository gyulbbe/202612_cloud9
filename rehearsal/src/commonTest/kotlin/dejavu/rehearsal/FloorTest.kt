package dejavu.rehearsal

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class FloorTest {
    /** Two rooms of 10 by 20 meters with a wall of two meters between them, open at the bottom. And an island. */
    private val floor = Floor.of("M0 0 l1000 0 0 1500 200 0 0 -1500 1000 0 0 2000 -2200 0z M5000 0 l500 0 0 500 -500 0z")
    private val left = Spot(500, 500)
    private val right = Spot(1_700, 500)

    @Test
    fun knowsWallsFromFloor() {
        assertTrue(floor.isOpen(left) && floor.isOpen(right))
        assertTrue(!floor.isOpen(Spot(1_100, 500)), "the wall")
        assertTrue(!floor.isOpen(Spot(-300, 500)) && !floor.isOpen(Spot(90_000, 500)), "outside")
    }

    @Test
    fun nobodySeesThroughTheWall() {
        assertTrue(!floor.sees(left, right))
        assertTrue(floor.sees(left, Spot(500, 1_900)))
        assertTrue(floor.sees(Spot(300, 1_800), Spot(2_000, 1_800)), "below the wall")
        assertTrue(floor.sees(left, left))
    }

    @Test
    fun walksAroundTheWall() {
        val way = assertNotNull(floor.way(left, right))
        assertEquals(left, way.corners.first())
        assertEquals(right, way.corners.last())
        way.corners.zipWithNext { a, b -> assertTrue(floor.sees(a, b), "$a to $b") }
        // A rope pulled tight around the wall is 24.4 meters long.
        assertTrue(way.meters in 24.3..25.5, "${way.meters} meters")
        assertTrue(way.corners.size <= 5, "${way.corners}")
        assertEquals(2, assertNotNull(floor.way(left, Spot(500, 1_500))).corners.size)
    }

    @Test
    fun thereIsNoWayToAnIsland() {
        assertNull(floor.way(left, Spot(5_250, 250)))
    }

    @Test
    fun aClickIntoAWallMeansTheFloorNextToIt() {
        assertEquals(left, floor.nearest(left))
        val near = floor.nearest(Spot(1_060, 500))
        assertTrue(floor.isOpen(near) && near.metersTo(Spot(1_060, 500)) < 1.0, "$near")
        assertNotNull(floor.way(left, Spot(1_060, 500)))
    }

    @Test
    fun holesAreWalls() {
        val yard = Floor.of(listOf(listOf(Spot(0, 0), Spot(2_000, 0), Spot(2_000, 2_000), Spot(0, 2_000)), listOf(Spot(800, 800), Spot(800, 1_200), Spot(1_200, 1_200), Spot(1_200, 800))))
        assertTrue(!yard.isOpen(Spot(1_000, 1_000)))
        assertTrue(yard.isOpen(Spot(500, 1_000)))
        assertTrue(assertNotNull(yard.way(Spot(300, 1_000), Spot(1_700, 1_000))).meters in 14.2..16.0)
    }
}

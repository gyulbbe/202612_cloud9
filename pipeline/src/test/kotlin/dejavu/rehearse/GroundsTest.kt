package dejavu.rehearse

import dejavu.World
import dejavu.habit.Film
import dejavu.maps.Atlas
import dejavu.model.Point
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class GroundsTest {
    private val sheet = Atlas[World.MAP]
    private val first = sheet.callouts.first()

    /** Nobody has walked anywhere yet, so there are no walls. */
    private val blank = Grounds(Film(listOf(World.series(1, listOf(World.round())))))[World.MAP]

    @Test
    fun aSpotIsCalledByItsCallout() {
        val (one, other) = sheet.callouts.take(2)
        assertEquals(listOf(one.label, other.label), blank.labels(listOf(one.at, other.at)))
        assertEquals(sheet.callouts.map { it.label }, sheet.callouts.map { blank.label(it.at) })
    }

    @Test
    fun twoSpotsInOnePlaceGetNamesThatTellThemApart() {
        val at = first.at
        // The game's x-axis points up on the minimap and its y-axis to the right.
        val (left, right) = blank.labels(listOf(at, Point(at.x, at.y + 100)))
        assertTrue(left.startsWith(first.label) && " near " in left)
        assertEquals(left.removeSuffix("left"), right.removeSuffix("right"))
        val names = blank.labels(listOf(Point(at.x + 100, at.y), at, Point(at.x - 100, at.y))).map { it.substringAfterLast(", ") }
        assertEquals(listOf("upper", "middle", "lower"), names)
    }

    @Test
    fun whatLiesBehindAWallIsAnotherRoom() {
        // Garage and Doors lie next to each other. Here nobody has ever walked from one to the other.
        val (garage, doors) = listOf("C Garage", "Mid Doors").map { name -> sheet.callouts.single { it.label == name }.at }
        val wall = garage.y + 400
        val random = Random(4)
        fun somewhere(slot: Int) = Point(garage.x + random.nextFloat() * 2_000 - 1_000, if (slot < 5) wall - 200 - random.nextFloat() * 2_000 else wall + 200 + random.nextFloat() * (doors.y - wall))
        val film = Film(List(5) { day -> World.series(day, List(24) { World.round(it + 1, track = World.track { _, slot -> somewhere(slot) }) }) })
        val ground = Grounds(film)[World.MAP]
        val behind = Point(garage.x, wall + 250)
        assertTrue(behind.distanceTo(garage) < behind.distanceTo(doors))
        assertEquals("C Garage", blank.label(behind))
        assertEquals("Mid Doors", ground.label(behind))
        assertEquals("C Garage", ground.label(Point(garage.x, wall - 250)))
    }
}

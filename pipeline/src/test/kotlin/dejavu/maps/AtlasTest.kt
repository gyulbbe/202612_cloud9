package dejavu.maps

import dejavu.World
import dejavu.model.Point
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class AtlasTest {
    private val sheet = Atlas[World.MAP]

    @Test
    fun aSpotIsCalledByItsCallout() {
        val (one, other) = sheet.callouts.take(2)
        assertEquals(listOf(one.label, other.label), sheet.labels(listOf(one.at, other.at)))
    }

    @Test
    fun twoSpotsInOnePlaceGetNamesThatTellThemApart() {
        val at = sheet.callouts.first().at
        // The game's x-axis points up on the minimap and its y-axis to the right.
        val (left, right) = sheet.labels(listOf(at, Point(at.x, at.y + 100)))
        assertTrue(left.startsWith(sheet.callouts.first().label) && " near " in left)
        assertEquals(left.removeSuffix("left"), right.removeSuffix("right"))
        val names = sheet.labels(listOf(Point(at.x + 100, at.y), at, Point(at.x - 100, at.y))).map { it.substringAfterLast(", ") }
        assertEquals(listOf("upper", "middle", "lower"), names)
    }
}

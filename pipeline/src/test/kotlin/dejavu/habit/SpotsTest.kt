package dejavu.habit

import dejavu.model.Point
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class SpotsTest {
    private val random = Random(9)

    private fun around(x: Float, y: Float, n: Int, spread: Float = 60f) =
        List(n) { Point(x + (random.nextFloat() - 0.5f) * 2 * spread, y + (random.nextFloat() - 0.5f) * 2 * spread) }

    @Test
    fun findsThePlacesWhereThingsKeepHappening() {
        val spots = Spots.find(around(0f, 0f, 200) + around(2_000f, 500f, 80))
        assertEquals(2, spots.centers.size)
        assertTrue(spots.centers[0].distanceTo(Point(0f, 0f)) < 30, "the busiest place comes first")
        assertTrue(spots.centers[1].distanceTo(Point(2_000f, 500f)) < 30)
    }

    @Test
    fun aOneOffIsNotASpotAndBelongsToNone() {
        val spots = Spots.find(around(0f, 0f, 200) + Point(5_000f, 5_000f))
        assertEquals(1, spots.centers.size)
        assertEquals(-1, spots.of(Point(5_000f, 5_000f)))
        assertEquals(0, spots.of(Point(100f, 100f)))
    }

    @Test
    fun theOrderOfTheMatchesDoesNotMatter() {
        val points = around(0f, 0f, 90) + around(900f, 0f, 90) + around(0f, 1_400f, 40)
        assertEquals(Spots.find(points).centers.map { it.x.toInt() to it.y.toInt() }, Spots.find(points.shuffled(random)).centers.map { it.x.toInt() to it.y.toInt() })
    }

    @Test
    fun nothingIsFoundInScatteredPoints() {
        assertEquals(0, Spots.find(List(300) { Point(random.nextFloat() * 20_000, random.nextFloat() * 20_000) }).centers.size)
    }
}

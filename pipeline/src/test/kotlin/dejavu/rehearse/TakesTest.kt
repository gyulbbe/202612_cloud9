package dejavu.rehearse

import dejavu.World
import dejavu.maps.Atlas
import dejavu.model.Cast
import dejavu.model.Point
import dejavu.model.Track
import dejavu.rehearsal.Act
import dejavu.rehearsal.Spot
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull

class TakesTest {
    private val site = Atlas[World.MAP].sites[0].at

    /** Slot 5 walks a meter per second to the right of the screen and dies after second [dies]. Before second [seen] nobody knows where they are. */
    private fun track(dies: Int = 99, seen: Int = Track.FIRST): Track {
        val seconds = 100
        val xy = ShortArray(seconds * 20)
        val alive = ShortArray(seconds) { 0x3FF }
        for (i in 0 until seconds) {
            val t = i + Track.FIRST
            xy[(i * 10 + 5) * 2] = if (t < seen) Track.MISSING else 0
            xy[(i * 10 + 5) * 2 + 1] = (100 * t).toShort()
            if (t > dies) alive[i] = (0x3FF and (1 shl 5).inv()).toShort()
        }
        return Track(seconds, xy, alive, ShortArray(seconds))
    }

    private fun act(at: Double, ability: String, facing: Int? = null) = Act(at, ability, Spot(site.y.toInt(), -site.x.toInt()), facing)

    @Test
    fun followsAPlayerForHalfAMinuteOrUntilTheyDie() {
        val alive = assertNotNull(Takes.of(World.round(track = track()), 5))
        assertEquals("cypher", alive.agent)
        assertEquals(31, alive.steps.size)
        // The game's Y axis runs to the right of the screen.
        assertEquals(Spot(3_000, 0), alive.steps.last())
        assertEquals(9, assertNotNull(Takes.of(World.round(track = track(dies = 8)), 5)).steps.size)
        assertNull(Takes.of(World.round(track = track(dies = -3)), 5), "who dies before the start has no part in the round")
        assertNull(Takes.of(World.round(track = track(seen = 4)), 5), "nobody knows where they began")
    }

    @Test
    fun keepsWhatTheOtherSideGetsToFeel() {
        val trip = { time: Float -> Cast(5, time, "trapwire", site, null) }
        val round = World.round(
            casts = listOf(
                // Two trips can be out at once. The first of three was picked up again.
                trip(-30f), trip(-20f), trip(-10f),
                Cast(5, 12f, "cyber-cage", site, Point(0f, 1f)),
                Cast(5, 20f, "gatecrash", site, null),
                Cast(6, 14f, "dark-cover", site, Point(1f, 0f)),
                Cast(5, 31f, "spycam", site, null),
            ),
        )
        assertEquals(listOf(act(-20.0, "trapwire"), act(-10.0, "trapwire"), act(12.0, "cyber-cage", facing = 0)), assertNotNull(Takes.of(round, 5)).acts)
        assertEquals(listOf(act(14.0, "dark-cover")), assertNotNull(Takes.of(round, 6)).acts, "which way they look does not matter for a smoke that is set on a map")
    }

    @Test
    fun directionsAreTheOnesOnTheScreen() {
        fun facing(aim: Point) = Takes.of(World.round(casts = listOf(Cast(5, 5f, "cyber-cage", site, aim))), 5)?.acts?.single()?.facing
        assertEquals(-90, facing(Point(1f, 0f)), "the game's X axis runs up")
        assertEquals(90, facing(Point(-1f, 0f)))
        assertEquals(0, facing(Point(0f, 1f)))
    }

    @Test
    fun placesHaveTheNamesThatPlayersUse() {
        val places = Takes.places(Atlas["haven"])
        assertEquals(Atlas["haven"].callouts.size, places.size)
        assertEquals("C Garage", places.single { it.name == "C Garage" }.name)
    }
}

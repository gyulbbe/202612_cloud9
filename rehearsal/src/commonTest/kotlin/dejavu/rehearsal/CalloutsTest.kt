package dejavu.rehearsal

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class CalloutsTest {
    /** Two rooms of 10 by 20 meters with a wall of two meters between them, open at the bottom. */
    private val floor = Floor.of("M0 0 l1000 0 0 1500 200 0 0 -1500 1000 0 0 2000 -2200 0z")
    private val places = listOf(Place("Left", Spot(200, 200)), Place("Right", Spot(1_300, 200)))

    @Test
    fun aSpotBelongsToThePlaceThatIsClosestOnFoot() {
        val nextToTheWall = Spot(900, 200)
        assertEquals("Right", Callouts(places).at(nextToTheWall).name, "in a straight line")
        assertEquals(Place("Left", nextToTheWall), Callouts(places, floor).at(nextToTheWall))
        assertEquals("Right", Callouts(places, floor).at(Spot(1_250, 1_400)).name)
    }

    @Test
    fun betweenTwoPlacesItIsTheOneThatCanBeSeen() {
        // Six meters around a pillar to the left one, seven straight to the right one.
        val pillar = Floor.of("M0 0 l2600 0 0 400 -2600 0z M700 0 l100 0 0 300 -100 0z")
        val callouts = Callouts(listOf(Place("Left", Spot(500, 100)), Place("Right", Spot(1_600, 100))), pillar)
        val behind = Spot(880, 100)
        assertTrue(assertNotNull(pillar.way(behind, Spot(500, 100))).meters < behind.metersTo(Spot(1_600, 100)))
        assertEquals("Right", callouts.at(behind).name)
        assertEquals("Left", callouts.at(Spot(620, 100)).name)
        assertEquals("Left", callouts.at(Spot(750, 380)).name, "both can be seen from below the pillar")
    }

    @Test
    fun everySpotHasAName() {
        val callouts = Callouts(places, floor)
        assertEquals("Left", callouts.at(Spot(1_050, 100)).name, "in the wall")
        assertEquals("Left", callouts.at(Spot(-50_000, 300)).name, "outside")
        assertEquals("Right", callouts.at(Spot(50_000, 300)).name)
    }

    @Test
    fun aPlaceInTheMiddleOfACrateIsTheFloorAroundIt() {
        val yard = Floor.of("M0 0 l3000 0 0 1000 -3000 0z M1300 300 l400 0 0 400 -400 0z")
        val callouts = Callouts(listOf(Place("Crate", Spot(1_500, 500)), Place("End", Spot(2_900, 500))), yard)
        assertEquals("Crate", callouts.at(Spot(1_800, 200)).name)
        assertEquals("End", callouts.at(Spot(2_700, 200)).name)
    }

    @Test
    fun aFewStepsWithinOnePlaceGoTowardsTheNext() {
        val callouts = Square.callouts
        assertEquals("A Long", callouts.towards(Square.A, Spot(400, 0)), "the closest on that side")
        assertEquals("D Site", callouts.towards(Square.A, Spot(0, 400)))
        assertEquals("A Long", callouts.towards(Square.B, Spot(2_600, 0)))
    }
}

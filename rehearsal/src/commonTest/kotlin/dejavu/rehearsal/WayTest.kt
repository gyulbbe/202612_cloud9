package dejavu.rehearsal

import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class WayTest {
    @Test
    fun directionsTurnClockwiseFromTheRightOfTheScreen() {
        val here = Spot(1_000, 1_000)
        assertEquals(0.0, here.degreesTo(Spot(2_000, 1_000)))
        assertEquals(90.0, here.degreesTo(Spot(1_000, 2_000)))
        assertEquals(-90.0, here.degreesTo(Spot(1_000, 0)))
        assertEquals(20.0, turn(-170.0, 170.0), 1e-9)
        assertEquals(180.0, turn(90.0, -90.0), 1e-9)
    }

    @Test
    fun walksAlongEveryCornerAndStopsAtTheEnd() {
        val way = Way(listOf(Spot(0, 0), Spot(1_000, 0), Spot(1_000, 500)))
        assertEquals(15.0, way.meters)
        assertEquals(Spot(0, 0), way.after(-3.0))
        assertEquals(Spot(400, 0), way.after(4.0))
        assertEquals(Spot(1_000, 200), way.after(12.0))
        assertEquals(Spot(1_000, 500), way.after(99.0))
        assertEquals(0.0, Way(listOf(Spot(7, 7))).meters)
        assertEquals(Spot(7, 7), Way(listOf(Spot(7, 7))).after(3.0))
    }

    @Test
    fun straighteningKeepsRealCorners() {
        val dodging = Way(listOf(Spot(0, 0), Spot(300, 20), Spot(600, -20), Spot(1_000, 0), Spot(1_020, 500), Spot(1_000, 1_000)))
        assertEquals(listOf(Spot(0, 0), Spot(1_000, 0), Spot(1_000, 1_000)), dodging.straightened(0.4).corners)
        assertEquals(dodging.corners, dodging.straightened(0.0).corners)
    }

    @Test
    fun closeEnoughIsTheSameQuestionAsMeters() {
        val a = Spot(-320, 777)
        for (dx in -600..600 step 75) for (dy in -600..600 step 75) {
            val b = Spot(a.x + dx, a.y + dy)
            if (abs(a.metersTo(b) - 5.0) > 1e-9) assertEquals(a.metersTo(b) <= 5.0, a.isWithin(5.0, b), "$dx, $dy")
        }
        assertTrue(a.isWithin(5.0, Spot(a.x + 300, a.y + 400)))
    }
}

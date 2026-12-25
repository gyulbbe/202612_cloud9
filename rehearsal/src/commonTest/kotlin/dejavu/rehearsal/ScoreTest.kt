package dejavu.rehearsal

import dejavu.rehearsal.Result.DONE
import dejavu.rehearsal.Result.ELSEWHERE
import dejavu.rehearsal.Result.MISSED
import dejavu.rehearsal.Result.OFF_TIME
import dejavu.rehearsal.Square.A
import dejavu.rehearsal.Square.B
import kotlin.test.Test
import kotlin.test.assertEquals

class ScoreTest {
    private val seat = seat(A, use(10.0, "snake-bite", A), use(22.0, "snake-bite", B), setUp = listOf(use(0.0, "poison-cloud", A)))

    private fun results(vararg done: Act) = Score.of(seat, done.toList()).map { it.result }

    @Test
    fun closeEnoughInPlaceAndTimeCounts() {
        assertEquals(listOf(DONE, DONE, DONE), results(Act(-20.0, "poison-cloud", Spot(300, 0)), Act(11.0, "snake-bite", Spot(300, 400)), Act(19.0, "snake-bite", B)))
    }

    @Test
    fun everythingElseIsAFailureOfItsOwnKind() {
        assertEquals(listOf(ELSEWHERE, OFF_TIME, MISSED), results(Act(-20.0, "poison-cloud", B), Act(14.0, "snake-bite", A)))
        assertEquals(listOf(MISSED, MISSED, MISSED), results(Act(10.0, "poison-cloud", A), Act(-3.0, "snake-bite", A)))
        assertEquals(listOf(MISSED, MISSED, MISSED), results())
    }

    @Test
    fun oneSnakeBiteIsNotCountedTwice() {
        assertEquals(listOf(MISSED, DONE, MISSED), results(Act(10.5, "snake-bite", A)))
    }

    @Test
    fun whoMissesTheFirstCanStillDoTheSecond() {
        assertEquals(listOf(MISSED, MISSED, DONE), results(Act(21.0, "snake-bite", B)))
    }

    @Test
    fun whatFitsBestBelongsTogether() {
        assertEquals(listOf(MISSED, DONE, DONE), results(Act(22.5, "snake-bite", B), Act(9.5, "snake-bite", A)))
        // Three tries for two orders: the late one in between is nobody's.
        assertEquals(listOf(MISSED, DONE, DONE), results(Act(9.0, "snake-bite", A), Act(15.0, "snake-bite", A), Act(24.0, "snake-bite", B)))
    }

    @Test
    fun saysHowFarOffItWas() {
        val (orb, first, second) = Score.of(seat, listOf(Act(-20.0, "poison-cloud", Spot(300, 0)), Act(9.5, "snake-bite", Spot(0, 600)), Act(26.0, "snake-bite", B)))
        assertEquals(Outcome(DONE, 3.0, null), orb, "before the round nobody looks at the clock")
        assertEquals(Outcome(ELSEWHERE, 6.0, -0.5), first)
        assertEquals(Outcome(OFF_TIME, 0.0, 4.0), second)
        assertEquals(Outcome(MISSED), Score.of(seat, emptyList()).first())
    }
}

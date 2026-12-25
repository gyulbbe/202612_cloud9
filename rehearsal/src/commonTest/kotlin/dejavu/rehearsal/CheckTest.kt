package dejavu.rehearsal

import dejavu.rehearsal.Square.A
import dejavu.rehearsal.Square.B
import dejavu.rehearsal.Square.C
import dejavu.rehearsal.Square.MIDDLE
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs

class CheckTest {
    private val check = Check()

    @Test
    fun aPossibleRoundHasNoProblems() {
        assertEquals(emptyList(), check.problems(seat(A, move(3.0, A, B), use(15.0, "snake-bite", B), move(18.0, B, C), use(28.0, "snake-bite", C), setUp = listOf(use(0.0, "poison-cloud", C)))))
        assertEquals(emptyList(), check.problems(seat(A)))
    }

    @Test
    fun nobodyRuns30MetersInTwoSeconds() {
        val problem = check.problems(seat(A, move(8.0, A, B), use(10.0, "snake-bite", B))).single()
        assertIs<Problem.TooFar>(problem)
        assertEquals(0, problem.order)
        assertEquals("Too far: 30 meters in 2 seconds. A person needs about 7.", problem.words)
    }

    @Test
    fun aWalkHasToEndBeforeTheNextBegins() {
        assertIs<Problem.TooFar>(check.problems(seat(A, move(3.0, A, B), move(6.5, B, C))).single())
        assertEquals("Too far: 30 meters in 3.5 seconds. A person needs about 7.", check.problems(seat(A, move(3.0, A, B), move(6.5, B, C))).single().words)
        assertEquals(emptyList(), check.problems(seat(A, move(3.0, A, B), move(9.6, B, C))))
    }

    @Test
    fun usingSomethingOnTheWayIsFine() {
        // After four seconds, one of them to react, they are 16 meters along.
        assertEquals(emptyList(), check.problems(seat(A, move(8.0, A, B), use(12.0, "snake-bite", MIDDLE))))
    }

    @Test
    fun theVoiceSaysOneThingAtATime() {
        val problem = check.problems(seat(A, use(10.0, "snake-bite", A), use(10.5, "poison-cloud", A))).single()
        assertIs<Problem.SpokenOver>(problem)
        assertEquals(1, problem.order)
        assertEquals("Nobody would hear this: the voice is still busy with the order before.", problem.words)
    }

    @Test
    fun whatComesRightAtTheStartHasBeenToldBefore() {
        assertEquals(emptyList(), check.problems(seat(A, move(0.0, A, B), use(0.4, "snake-bite", A))))
        val exact = Voice(mapOf("walk/b-site" to 1.5))
        assertEquals(emptyList(), Check(exact).problems(seat(A, move(1.5, A, B))))
    }

    @Test
    fun aPersonCanRememberOnlySoMuch() {
        val busy = seat(A, move(1.0, A, MIDDLE), move(6.0, MIDDLE, A), move(12.0, A, MIDDLE), move(18.0, MIDDLE, A), setUp = List(5) { use(0.0, "snake-bite", A) })
        assertEquals(listOf(null to "More than 4 abilities to set up are too much for one person.", 3 to "More than 3 walks are too much for one person."), check.problems(busy).map { it.order to it.words })
        val shooter = seat(A, *Array(4) { use(5.0 * (it + 1), "snake-bite", A) })
        assertEquals("More than 3 abilities are too much for one person.", check.problems(shooter).single().words)
    }

    @Test
    fun ordersComeOneAfterTheOtherWithinHalfAMinute() {
        val problems = check.problems(seat(A, use(12.0, "snake-bite", A), use(8.0, "snake-bite", A), use(31.0, "snake-bite", A)))
        assertEquals(listOf(1, 2), problems.map { it.order })
        assertEquals("An order needs a time between 1:40 and 1:10, and not before the one above it.", problems.first().words)
    }
}

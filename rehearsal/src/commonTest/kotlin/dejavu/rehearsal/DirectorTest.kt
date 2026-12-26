package dejavu.rehearsal

import dejavu.rehearsal.Square.A
import dejavu.rehearsal.Square.B
import dejavu.rehearsal.Square.C
import dejavu.rehearsal.Square.D
import dejavu.rehearsal.Square.MIDDLE
import kotlin.math.abs
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class DirectorTest {
    private val director = Director(Square.callouts)
    private fun seat(steps: Steps, vararg acts: Act) = director.seat(Take("viper", steps.until(30), acts.toList()))

    /** Meters between the player and somebody who listens, on average over the half minute. */
    private fun off(seat: Seat, steps: List<Spot>) = steps.indices.map { seat.whereAt(it.toDouble()).metersTo(steps[it]) }.average()

    @Test
    fun whoeverListensGoesWhereThePlayerWent() {
        val steps = Steps(A).wait(9).walk(B)
        val seat = seat(steps, Act(-20.0, "poison-cloud", D), Act(22.0, "snake-bite", B, facing = 90))
        assertEquals("viper", seat.agent)
        assertEquals("A Site", seat.start.name)
        assertEquals(listOf(Use(0.0, Place("D Site", D), "poison-cloud")), seat.setUp)
        val (walk, bite) = seat.orders
        assertEquals("B Site", walk.place.name)
        // They leave at second 9, and it takes a second to react.
        assertTrue(abs(walk.at - 8.0) <= 1.0, "told at ${walk.at}")
        assertEquals(Use(22.0, Place("B Site", B), "snake-bite", 90), bite)
        assertEquals(0, seat.leftOut)
        assertTrue(off(seat, steps.until(30)) < 1.0)
    }

    @Test
    fun whoStaysPutHearsNothing() {
        val seat = seat(Steps(C))
        assertEquals(emptyList(), seat.orders)
        assertEquals(C, seat.whereAt(17.0))
        assertEquals("C Site", seat.start.name)
    }

    @Test
    fun smallStepsAreNotWorthAnOrder() {
        assertEquals(emptyList(), seat(Steps(A).wait(3).walk(Spot(150, 0)).wait(3).walk(Spot(0, 100)).wait(3).walk(A)).orders)
    }

    @Test
    fun whatNobodyCanReachIsLeftOutAndCounted() {
        // Somebody who teleports is 30 meters away a second later.
        val seat = seat(Steps(A).wait(2).walk(B, 30.0), Act(3.0, "snake-bite", B), Act(20.0, "snake-bite", B))
        assertEquals(1, seat.leftOut)
        assertEquals(listOf(20.0), seat.uses.map { it.at })
        assertEquals("B Site", seat.moves.single().place.name)
    }

    @Test
    fun goesTheWayThePlayerWentWithoutItsLoops() {
        // They look around the corner, come back, and go on to D: from A to D it is 30 meters, not 60.
        val seat = seat(Steps(A).walk(MIDDLE).walk(A).walk(D))
        assertEquals(D, seat.whereAt(30.0))
        assertTrue(seat.moves.sumOf { it.way.meters } <= 61.0)
        val corner = seat(Steps(A).wait(4).walk(B).walk(C).wait(3), Act(25.0, "snake-bite", C))
        assertTrue(corner.moves.any { move -> move.way.corners.any { it.metersTo(B) < 1.0 } }, "nobody cuts through the wall between A and C")
    }

    /** From one second to the next a player can be on the other side of a corner. */
    @Test
    fun nobodyIsSentThroughAWall() {
        // Two rooms with a wall between them, open at the bottom.
        val floor = Floor.of("M0 0 l1000 0 0 1500 200 0 0 -1500 1000 0 0 2000 -2200 0z M5000 0 l500 0 0 500 -500 0z")
        val rooms = Director(Callouts(listOf(Place("A Site", Spot(500, 500)), Place("B Site", Spot(1_700, 500))), floor))
        val steps = Steps(Spot(500, 500)).wait(5).walk(Spot(950, 1_400)).walk(Spot(1_250, 1_400)).walk(Spot(1_700, 500)).until(30)
        val seat = rooms.seat(Take("viper", steps, listOf(Act(25.0, "snake-bite", Spot(1_700, 500)))))
        assertEquals("B Site", seat.moves.last().place.name)
        assertEquals(0, seat.leftOut)
        for (move in seat.moves) move.way.corners.zipWithNext { a, b -> assertTrue(floor.sees(a, b), "$a to $b") }
        // To an island one can only jump, so nobody is told to go there.
        val jump = rooms.seat(Take("viper", Steps(Spot(500, 500)).wait(5).walk(Spot(5_250, 250), 99.0).until(30), listOf(Act(25.0, "snake-bite", Spot(5_250, 250)))))
        assertEquals(emptyList(), jump.orders)
        assertEquals(1, jump.leftOut)
    }

    @Test
    fun knowsTheWaysBeforeTheRound() {
        // From A to D there is a wall across the square. The only way around it is at the far side.
        val floor = Floor.of("M-200 -200 l3600 0 0 3600 -3600 0 0 -1800 3000 0 0 -200 -3000 0z")
        val take = Take("viper", Steps(A).until(30), listOf(Act(-20.0, "poison-cloud", D), Act(-9.0, "toxic-screen", C)))
        val seat = Director(Callouts(Square.places, floor)).seat(take, spawn = B)
        val (first, second, start) = seat.before
        assertEquals(listOf(B to D, D to C, C to A), listOf(first, second, start).map { it.corners.first() to it.corners.last() })
        assertTrue(first.meters in 47.0..48.0 && start.meters in 47.0..60.0, "${first.meters} and ${start.meters}, not 42")
        assertEquals(30.0, second.meters)
        for (way in seat.before) way.corners.zipWithNext { a, b -> assertTrue(floor.sees(a, b), "$a to $b") }
        assertEquals(listOf(0.0, 30.0, 42.4), director.seat(take).before.map { (it.meters * 10).toInt() / 10.0 }, "nobody knows of a wall, or where they come from")
    }

    @Test
    fun twoThingsAtOnceAreTooMuch() {
        val seat = seat(Steps(A), Act(10.0, "snake-bite", A), Act(10.4, "poison-cloud", A), Act(16.0, "snake-bite", A))
        assertEquals(listOf(10.0, 16.0), seat.uses.map { it.at })
        assertEquals(1, seat.leftOut)
    }

    @Test
    fun nobodyIsAskedForMoreThanTheyCanRemember() {
        val steps = Steps(A).walk(B).walk(A).walk(B).walk(A).walk(B)
        val busy = seat(steps, *Array(6) { Act(-40.0 + it, "stars", A) }, *Array(6) { Act(4.0 + 4 * it, "snake-bite", steps.until(30)[4 + 4 * it]) })
        assertEquals(Seat.MOST_SET_UPS, busy.setUp.size)
        assertTrue(busy.moves.size <= Seat.MOST_MOVES && busy.uses.size <= Seat.MOST_USES)
        assertEquals(12, busy.setUp.size + busy.uses.size + busy.leftOut)
        val lazy = Director(Square.callouts, limits = Director.Limits(setUps = 0, moves = 0, uses = 0)).seat(Take("viper", steps.until(30), listOf(Act(5.0, "snake-bite", B))))
        assertEquals(emptyList(), lazy.orders)
        assertEquals(1, lazy.leftOut)
    }

    @Test
    fun aFewStepsOnTheSameSiteGetADirection() {
        val seat = seat(Steps(A).wait(8).walk(Spot(600, 0)))
        val move = seat.moves.single()
        assertEquals("A Site", move.place.name)
        assertEquals("A Long", move.towards)
        assertEquals("towards/a-long", Voice.move(move))
        // Nothing lies up and to the left, so it is whatever comes closest.
        assertEquals("A Long", seat(Steps(A).wait(8).walk(Spot(100, -600))).moves.single().towards)
    }

    @Test
    fun whoDiesEarlyIsOnlyFollowedThatFar() {
        val seat = director.seat(Take("viper", Steps(A).walk(B, 4.0).until(9), listOf(Act(5.0, "snake-bite", Spot(2_000, 0)), Act(14.0, "snake-bite", B))))
        assertTrue(seat.orders.all { it.at <= 9.0 })
        assertEquals(0, seat.leftOut, "what a dead player used is not something anybody left out")
        assertFailsWith<IllegalArgumentException> { director.seat(Take("viper", emptyList(), emptyList())) }
    }

    /** Whatever people did, a stand-in must be able to do what they are told. */
    @Test
    fun roundsFromFilmAreAlwaysPossible() {
        val random = Random(26)
        val corners = listOf(A, MIDDLE, B, C, D, Spot(1_500, 1_500), Spot(700, 2_400))
        val check = Check()
        var asked = 0
        var used = 0
        repeat(300) { case ->
            val steps = Steps(corners.random(random)).apply { repeat(random.nextInt(6)) { wait(random.nextInt(8)); walk(corners.random(random), random.nextDouble(2.0, 7.0)) } }.until(random.nextInt(8, 40))
            val acts = List(random.nextInt(7)) { random.nextInt(-20, 34) }.map { at -> Act(at + random.nextDouble(), listOf("snake-bite", "poison-cloud", "toxic-screen").random(random), steps[at.coerceIn(steps.indices)]) }.sortedBy { it.at }
            val seat = director.seat(Take("viper", steps, acts))
            assertEquals(emptyList(), check.problems(seat).map { it.words }, "case $case")
            val alive = acts.count { it.at <= minOf(steps.lastIndex, 30) }
            assertEquals(alive, seat.setUp.size + seat.uses.size + seat.leftOut, "case $case")
            val followed = steps.take(31)
            assertTrue(off(seat, followed) <= off(Seat("viper", emptyList(), seat.start, emptyList()), followed) + 1e-9 || seat.uses.isNotEmpty(), "case $case: orders lead away from the player")
            val cues = Voice().round(seat)
            cues.zipWithNext { a, b -> assertTrue(a.until <= b.from + 1e-9, "case $case: ${a.phrase} until ${a.until}, ${b.phrase} from ${b.from}") }
            asked += seat.uses.size
            used += acts.count { it.at >= 0 && it.at <= minOf(steps.lastIndex, 30) }
        }
        assertTrue(asked > 0.6 * used, "$asked of $used")
    }
}

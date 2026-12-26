package dejavu.export

import dejavu.World
import dejavu.habit.Film
import dejavu.maps.Atlas
import dejavu.model.Cast
import dejavu.model.Point
import dejavu.model.Round
import dejavu.model.Side
import dejavu.rehearse.Decks
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class RehearsalsTest {
    private val sites = Atlas[World.MAP].sites.map { it.at }

    /**
     * The defenders' Cypher puts a trap down in three rounds of four, blue's on the first site and red's on the last one.
     * Their Omen walks out of the first site and smokes from where they stop.
     */
    private fun round(day: Int, number: Int): Round {
        val (attack, defense) = if (number <= 12) "red" to "blue" else "blue" to "red"
        val trip = if (defense == "blue") sites.first() else sites.last()
        return World.round(
            number, attack, defense, attackersWon = number % 2 == 0,
            players = World.players(attack, defense, attackers = listOf("cypher", "omen", "sova", "jett", "skye")),
            casts = listOfNotNull(Cast(5, -10f, "trapwire", trip, null).takeIf { (day + number) % 4 != 0 }, Cast(6, 20f, "dark-cover", outside(1f), null)),
            track = World.track { second, slot -> if (slot == 6) outside((second / 12f).coerceIn(0f, 1f)) else if (slot == 5) trip else sites.first() },
        )
    }

    private fun outside(share: Float) = Point(sites.first().x + 3_000 * share, sites.first().y)

    private val film = Film(List(100) { day -> World.series(day, List(24) { round(day, it + 1) }) })
    private val match = film.matches.lastIndex
    private val spawn = Decks(film).grounds[World.MAP].callouts.places.first { it.name == "Defender Spawn" }.spot
    private val dto = { m: Int -> MatchDto("m$m", "day $m", "Test Cup", listOf("red", "blue"), listOf(World.MAP)) }

    private val opening = Opening("s$match-blue-${World.MAP}-defense", "s${match - 1}", 3, "trapwire")
    private fun rehearsals(wanted: (String) -> Boolean = { true }) = Rehearsals(film, Rosters(film), mapOf("red" to "Red", "blue" to "Blue"), Decks(film), dto, opening, wanted)
    private fun briefs(rehearsals: Rehearsals) = Briefs(film, Rosters(film), setOf(match), emptySet(), rehearsals = rehearsals, dto = dto).fixture(match).briefs

    @Test
    fun aBriefComesWithSixRoundsThatShowItsHabitsAsOftenAsWeExpectThem() {
        val rehearsals = rehearsals()
        val side = briefs(rehearsals).single { it.team == "blue" }.maps.single().defense
        assertEquals("s$match-blue-${World.MAP}-defense", side.rehearsal)
        val dealt = rehearsals.all.getValue(assertNotNull(side.rehearsal))

        assertEquals("m$match", dealt.match?.id)
        assertEquals("Blue", dealt.name)
        assertEquals(listOf("trapwire"), dealt.habits.map { it.what })
        assertEquals(Rehearsals.ROUNDS, dealt.rounds.size)
        assertEquals(Rehearsals.ROUNDS, dealt.rounds.distinctBy { it.match to it.number }.size)
        assertTrue(dealt.rounds.count { 0 in it.habits } in 4..5, "three of four is four and a half of six")
        assertEquals(listOf("Red"), dealt.film.map { it.against }.distinct())
        assertEquals(36, dealt.from)
        for (r in dealt.rounds) assertEquals(r.number % 2 != 0, r.won, "they defend")
    }

    @Test
    fun everySeatHasThePlayerAndTheirOrders() {
        val rehearsals = rehearsals()
        briefs(rehearsals)
        val dealt = rehearsals.all.getValue("s$match-blue-${World.MAP}-defense")
        assertEquals(setOf("cypher", "omen", "sova", "jett", "skye"), dealt.agents.toSet())
        assertEquals("omen", dealt.agents.first(), "uses something in every round")
        assertEquals("cypher", dealt.agents[1])
        for (r in dealt.rounds) {
            assertEquals(dealt.agents, r.seats.map { it.agent })
            assertEquals(0 in r.habits, r.seats[1].setUp.any { it.what == "trapwire" && it.at == null })
            for (seat in r.seats) {
                assertEquals(seat.setUp.size + 1, seat.before.size, "one way to each thing, and one to the start")
                assertEquals(listOf(spawn.x, spawn.y), seat.before.first().take(2))
                assertEquals(seat.setUp.map { listOf(it.x, it.y) } + listOf(listOf(seat.start.x, seat.start.y)), seat.before.map { it.takeLast(2) })
            }
            val (walk, smoke) = r.seats[0].orders
            assertEquals("blue 1", r.seats[0].player)
            assertNull(walk.what)
            val way = assertNotNull(walk.way)
            assertTrue(way.size >= 4 && way.size % 2 == 0)
            assertEquals(listOf(walk.x, walk.y), way.takeLast(2))
            assertEquals("dark-cover" to 20.0, smoke.what to smoke.at)
        }
    }

    @Test
    fun onlyWhatIsWantedIsWritten() {
        val none = rehearsals { false }
        assertEquals("s$match-blue-${World.MAP}-defense", briefs(none).single { it.team == "blue" }.maps.single().defense.rehearsal, "a brief says that there could be one")
        assertTrue(none.all.isEmpty())
        assertNull(rehearsals().deal("blue", World.MAP, Side.DEFENSE, 0, emptyList()), "there is no film yet")
        assertFalse("next" in rehearsals().also { it.deal("blue", World.MAP, Side.DEFENSE, match, emptyList()) }.all.keys.single())
        assertEquals("next-blue-${World.MAP}-defense", rehearsals().deal("blue", World.MAP, Side.DEFENSE, film.matches.size, emptyList()))
    }

    @Test
    fun theFirstPageGetsOneRoundAndWhatHappenedInTheMatchAfterIt() {
        val rehearsals = rehearsals { false }
        assertNull(rehearsals.solo)
        briefs(rehearsals)
        val solo = assertNotNull(rehearsals.solo)
        assertEquals(listOf(3), solo.rehearsal.rounds.map { it.number })
        assertNull(solo.rehearsal.covers)

        assertEquals(solo.rehearsal.agents, solo.team.map { it.agent })
        assertEquals(setOf("blue 0", "blue 1", "blue 2", "blue 3", "blue 4"), solo.team.map { it.player }.toSet())
        assertEquals(listOf("red 0", "red 1", "red 2", "red 3", "red 4"), solo.opponents.map { it.player })
        for (path in solo.team + solo.opponents) assertEquals(2 * 61, path.xy.size, "every half second from 0 to 30")

        assertEquals("trapwire", solo.rehearsal.habits[solo.habit].what)
        // They defend in rounds 1 to 12, and three times out of four the trap is there.
        assertEquals((1..12).map { if ((match + it) % 4 != 0) '1' else '0' }.joinToString(""), solo.seen)
        assertEquals(solo.seen.map { it == '1' }, solo.answers.map { it != null })
    }
}

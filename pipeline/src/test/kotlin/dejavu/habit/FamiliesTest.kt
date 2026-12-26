package dejavu.habit

import dejavu.World
import dejavu.maps.Atlas
import dejavu.maps.Kit
import dejavu.model.Cast
import dejavu.model.Point
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class FamiliesTest {
    private val sites = Atlas[World.MAP].sites.map { it.at }
    private val family = Families.SETUP_DEFENSE

    private fun trip(at: Point, time: Float = -10f) = Cast(5, time, "trapwire", at, null)

    private fun clip(vararg casts: Cast) = Film(listOf(World.series(0, listOf(World.round(casts = casts.toList()))))).clips.single()

    @Test
    fun aTripThatWasPickedUpAgainDoesNotCount() {
        // Cypher carries two trips. The first of three was taken back before the round began.
        val film = Film(List(80) { day -> World.series(day, listOf(World.round(casts = listOf(trip(sites[0], -30f), trip(sites[1], -20f), trip(sites[2], -10f))))) })
        val pool = family.pools(film, film.matches.size).single()
        assertEquals(2, pool.habits.size)
        assertTrue(pool.habits.none { it.at!!.distanceTo(sites[0]) < 500 })
        assertEquals(80, pool.lines.sumOf { it.seen[0] })
    }

    @Test
    fun aTimeoutDoesNotTakeTheTripAway() {
        val film = Film(List(130) { day -> World.series(day, listOf(World.round(casts = listOf(trip(sites[0], -300f))))) })
        assertEquals(1, family.pools(film, film.matches.size).single().lines.first().seen[0])
    }

    @Test
    fun aRoundWithoutTheTripIsAnAnswerToo() {
        val film = Film(List(130) { day -> World.series(day, listOf(World.round(2, casts = listOf(trip(sites[0]))), World.round(3))) })
        val line = family.pools(film, film.matches.size).single().lines.first()
        assertEquals(2, line.rounds.size)
        assertEquals(1, line.seen[0])
        assertTrue(line.shows(0, 0) && !line.shows(0, 1))
        assertEquals(listOf(2, 3), line.numbers.toList())
    }

    @Test
    fun spotsAreLearnedFromEarlierMatchesOnly() {
        val film = Film(List(260) { day -> World.series(day, listOf(World.round(casts = listOf(trip(if (day < 130) sites[0] else sites[1]))))) })
        val pool = family.pools(film, learnUntil = 130).single()
        assertEquals(1, pool.habits.size)
        assertTrue(pool.habits[0].at!!.distanceTo(sites[0]) < 100, "the second place was first used later")
    }

    /** The app lists what is equally likely in this order. It once was another one in every run of the program. */
    @Test
    fun theQuestionsComeInTheOrderOfTheFilm() {
        val setups = Kit.SENTINELS.flatMap { (agent, abilities) -> abilities.map { agent to it } }
        val rounds = setups.map { (agent, ability) ->
            World.round(players = World.players("red", "blue", sentinel = agent), casts = listOf(Cast(5, -10f, ability, sites[0], null)))
        }
        val film = Film(List(120) { World.series(it, rounds) })
        assertEquals(setups, family.pools(film, film.matches.size).map { it.key.agent to it.key.ability })
    }

    @Test
    fun utilityAfterTheOpeningIsNotSetup() {
        assertTrue(family.pools(Film(List(130) { World.series(it, listOf(World.round(casts = listOf(trip(sites[0], 20f))))) }), 130).isEmpty())
    }

    @Test
    fun theSetupSiteIsWhereMostOfTheUtilityStands() {
        assertEquals(2, setupSite(clip(trip(sites[2]), trip(sites[2])), 5))
        assertEquals(-1, setupSite(clip(trip(sites[0]), trip(sites[2])), 5), "split between two sites")
        assertNull(setupSite(clip(), 5), "nothing placed")
        assertNull(setupSite(clip(trip(sites[2])), 6), "not a sentinel")
    }

    @Test
    fun threeAttackersNearASiteAreAHit() {
        fun hit(attackers: Int) = Film(
            listOf(World.series(0, listOf(World.round(track = World.still { slot -> if (slot < attackers) sites[1] else Point(-15_000f, -15_000f) })))),
        ).clips.single().hit
        assertNull(hit(2))
        assertEquals(1, hit(3)?.site)
        assertEquals(0, hit(3)?.time)
    }
}

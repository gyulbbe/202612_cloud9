package dejavu.export

import dejavu.World
import dejavu.habit.Film
import dejavu.maps.Atlas
import dejavu.model.Cast
import dejavu.model.Round
import dejavu.model.Series
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

/**
 * What a rehearsal is worth in a league of which we know the truth. Every team defends from a place of its own: Cypher
 * puts a trap there in three rounds of four, and Omen's smoke comes from there after twelve seconds. When they attack,
 * all teams do the same.
 */
class CoverageTest {
    private fun standIns(partners: Int, done: Double, rounds: Int = 6) = coverage.share(Practice.StandIns(rounds, partners, done)).met

    @Test
    fun morePeopleWhoDoMoreShowMore() {
        for (partners in Coverage.PARTNERS) Coverage.DONE.zipWithNext { a, b -> assertTrue(standIns(partners, a) < standIns(partners, b)) }
        for (done in Coverage.DONE) listOf(2, 3, 4, 5).zipWithNext { a, b -> assertTrue(standIns(a, done) <= standIns(b, done) + 1e-9) }
        assertTrue(standIns(5, 0.7, rounds = 12) > standIns(5, 0.7, rounds = 6))
        assertTrue(standIns(5, 1.0, rounds = 12) <= coverage.share(Practice.Film).met + 1e-9, "nobody shows what was never on film")
    }

    @Test
    fun onlyTheirOwnRoundsShowWhatIsTheirs() {
        // On defense a team uses 1.75 things in a round, on attack one. Only the last one is the same for everybody.
        val everybody = 1 / 2.75
        for (similar in listOf(true, false)) assertEquals(everybody, coverage.share(Practice.Scrim(6, similar)).met, 0.02)
        assertEquals(everybody, coverage.share(Practice.SimilarDealt(6)).met, 0.02)
        assertEquals(1.0, coverage.share(Practice.Film).met, 0.02)
        assertEquals(1.0, standIns(5, 1.0), 0.02)

        val lead = coverage.lead(Practice.StandIns(6, 5, 1.0), Practice.Scrim(6, similar = true))
        assertEquals(1 - everybody, lead.met, 0.03)
        assertTrue(lead.within < 0.05)
    }

    @Test
    fun thePassMarkIsTheFirstShareThatIsEnough() {
        val pass = assertNotNull(coverage.passMark(6, 5))
        val bar = coverage.share(Practice.SimilarDealt(6)).met
        assertTrue(standIns(5, pass) > bar)
        assertTrue(Coverage.DONE.filter { it < pass }.all { standIns(5, it) <= bar })
    }

    @Test
    fun whoeverStandsStillIsEasyToFollow() {
        val listeners = coverage.listeners()
        assertTrue(listeners.seats > 1_000)
        assertEquals(0.0, listeners.metersOff)
        assertEquals(0.0, listeners.walks)
        assertEquals(1.0, listeners.asked)
        assertEquals(0, listeners.problems)
        // One of the eight teams puts its trap too far away from where it comes in, in three rounds of four. When they attack, nobody has to walk.
        assertTrue(listeners.pauses in 0.04..0.07, "${listeners.pauses}")
    }

    @Test
    fun saysTheSameEveryTime() {
        val (one, two) = List(2) { kotlinx.serialization.json.Json.encodeToString(Coverage(film, Rosters(film)).dto()) }
        assertEquals(one, two)
    }

    private companion object {
        val TEAMS = List(8) { "team $it" }
        const val MATCHES = 100

        val film by lazy { Film(List(MATCHES) { match(it, Random(it)) }) }
        val coverage by lazy { Coverage(film, Rosters(film)) }

        fun match(n: Int, luck: Random): Series {
            val (host, guest) = TEAMS[n % 8] to TEAMS[(n + 1 + n / 8 % 7) % 8]
            return World.series(3 * n, List(24) { if (it < 12) round(it + 1, host, guest, luck) else round(it + 1, guest, host, luck) }, guest = guest, host = host)
        }

        fun round(number: Int, attack: String, defense: String, luck: Random): Round {
            val callouts = Atlas[World.MAP].callouts
            val home = callouts[2 * TEAMS.indexOf(defense)].at
            val elsewhere = callouts[2 * TEAMS.indexOf(defense) + 1].at
            val spawn = callouts.first { it.label == "Attacker Spawn" }.at
            val casts = buildList {
                if (luck.nextInt(4) > 0) add(Cast(5, -10f, "trapwire", home, null))
                add(Cast(6, 12f, "dark-cover", home, null))
                add(Cast(1, 5f, "recon-bolt", spawn, null))
            }
            return World.round(number, attack, defense, casts = casts, track = World.still { if (it < 5) spawn else if (it < 7) home else elsewhere })
        }
    }
}

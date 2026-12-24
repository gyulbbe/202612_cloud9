package dejavu.export

import dejavu.World
import dejavu.habit.Film
import dejavu.maps.Atlas
import dejavu.model.Cast
import dejavu.model.Plant
import dejavu.model.Point
import dejavu.model.Round
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.encodeToJsonElement
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

/** WalkTest guards the forecasts. This guards the page that is made from them. */
class BriefsTest {
    private val sites = Atlas[World.MAP].sites.map { it.at }

    /** Everybody keeps their agent when the teams change sides. */
    private fun players(attack: String, defense: String, sentinel: String, loadout: Int = 4_000) =
        World.players(attack, defense, sentinel, loadout, attackers = listOf(sentinel, "omen", "sova", "jett", "skye"))

    /**
     * Blue's Cypher trips the first site in seven rounds of eight, red's the last one. Attackers go wherever they like.
     * @param shirt the team that blue's five play for
     */
    private fun ordinary(day: Int, n: Int, shirt: String = "blue"): Round {
        val (attack, defense) = if (n < 4) "red" to "blue" else "blue" to "red"
        val trip = if (defense == "blue") sites.first() else sites.last()
        return World.round(
            number = n + 2, attack = attack.replace("blue", shirt), defense = defense.replace("blue", shirt), attackersWon = (day + n) % 2 == 0,
            players = players(attack, defense, "cypher"),
            casts = listOf(Cast(2, 3f, "recon-bolt", sites[1], Point(1f, 0f))) + if ((day + n) % 8 == 0) emptyList() else listOf(Cast(5, -10f, "trapwire", trip, Point(0f, 1f))),
            plant = Plant(40f, sites[(day + n) % sites.size], day % 5),
            track = World.still { slot -> sites[(if (slot < 5) day + n else slot) % sites.size] },
        )
    }

    /** Another agent, other spots, no money, and the other team wins. */
    private fun upsideDown(day: Int, n: Int): Round = ordinary(day, n).let { r ->
        World.round(
            number = r.number, attack = r.attackers, defense = r.defenders, attackersWon = !r.attackersWon,
            players = players(r.attackers, r.defenders, "killjoy", loadout = 500),
            casts = listOf(Cast(5, -10f, "turret", sites[1], null)), plant = Plant(20f, sites[0], 0), track = World.still { Point(0f, 0f) },
        )
    }

    /** A season in which everything changes with match [twist]. */
    private fun season(twist: Int) = Film(List(MATCHES) { day -> World.series(day, List(8) { if (day < twist) ordinary(day, it) else upsideDown(day, it) }) })

    private fun fixture(film: Film): FixtureDto = Briefs(film, Rosters(film), setOf(FIXTURE), emptySet()) { MatchDto("m$it", "day $it", "Test Cup", listOf("red", "blue"), listOf(World.MAP)) }.fixture(FIXTURE)

    /** The page as it was before the match: without the marks for what happened. */
    private fun eveningBefore(f: FixtureDto): JsonElement = without("actual", Json.encodeToJsonElement(f.briefs))

    private fun without(key: String, e: JsonElement): JsonElement = when (e) {
        is JsonObject -> JsonObject(e.filterKeys { it != key }.mapValues { without(key, it.value) })
        is JsonArray -> JsonArray(e.map { without(key, it) })
        else -> e
    }

    @Test
    fun theBriefIsTheSameWhateverHappensInTheMatchAndAfterIt() {
        val asPlayed = fixture(season(twist = MATCHES))
        val otherwise = fixture(season(twist = FIXTURE))
        assertEquals(eveningBefore(asPlayed), eveningBefore(otherwise))
        assertNotEquals(Json.encodeToJsonElement(asPlayed.games), Json.encodeToJsonElement(otherwise.games), "the match itself did go differently")
        assertNotEquals(eveningBefore(asPlayed), eveningBefore(fixture(season(twist = FIXTURE - 1))), "and the match before it does count")
    }

    @Test
    fun theBriefSaysWhatSetsTheTeamApart() {
        val (red, blue) = fixture(season(twist = MATCHES)).briefs
        val trip = blue.numbered().single { it.what == "trapwire" }
        assertEquals("LOCK", trip.verdict)
        assertEquals("cypher", trip.agent)
        assertTrue(checkNotNull(trip.pick) > 0.9)
        assertTrue(red.numbered().single { it.what == "trapwire" }.let { it.x != trip.x || it.y != trip.y })
        assertTrue(blue.numbered().none { it.what == "recon-bolt" }, "both teams do that")
    }

    @Test
    fun everyRoundOnFilmSaysWhereTheAttackWentAndWhoWon() {
        val trip = fixture(season(twist = MATCHES)).briefs[1].numbered().single { it.what == "trapwire" }
        val latest = trip.tape.first()
        val expected = (0..3).map { FIXTURE - 1 + it }.map { n -> "abc"[n % 3].let { if (n % 2 == 0) it.uppercaseChar() else it } }
        assertEquals(expected.joinToString(""), latest.attack)
        assertEquals(latest.rounds.length, latest.attack?.length)
        assertEquals(latest.rounds.map { 0 }, latest.hit)
        assertEquals(latest.rounds.map { 90 }, latest.seconds)
        assertEquals(-10, trip.second)
    }

    @Test
    fun filmOfAPlayerFromAnotherTeamSaysWhichTeam() {
        val moved = Film(List(MATCHES) { day -> (if (day < FIXTURE - 2) "green" else "blue").let { shirt -> World.series(day, List(8) { ordinary(day, it, shirt) }, guest = shirt) } })
        val trip = fixture(moved).briefs[1].numbered().single { it.what == "trapwire" }
        assertEquals(listOf(null, null, "green", "green"), trip.tape.take(4).map { it.team })
        assertTrue(trip.fades > 0)
    }

    private companion object {
        const val MATCHES = 200
        const val FIXTURE = 150
    }
}

package dejavu.rehearse

import dejavu.World
import dejavu.habit.Film
import dejavu.maps.Atlas
import dejavu.model.Cast
import dejavu.model.Point
import dejavu.model.Round
import dejavu.model.Series
import dejavu.model.Side
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull

class DecksTest {
    private val site = Atlas[World.MAP].sites[0].at

    /** Blue defends twelve rounds with this [sentinel], and puts a trap down in every one of them. */
    private fun match(day: Int, sentinel: String = "cypher", rounds: Int = 12, map: String = World.MAP): Series = World.series(day, List(rounds) { round(it + 1, sentinel) }, map)
    private fun round(number: Int, sentinel: String): Round = World.round(number, players = World.players("red", "blue", sentinel), casts = listOf(Cast(5, -10f, "trapwire", site, null)), track = World.still { Point(100f * it, 0f) })

    private fun deck(vararg matches: Series, side: Side = Side.DEFENSE) = Film(matches.toList()).let { film -> Decks(film).of("blue".takeIf { side == Side.DEFENSE } ?: "red", World.MAP, side, film.matches.lastIndex) }

    private fun Deck?.days() = assertNotNull(this).film.map { it.match }.distinct()

    @Test
    fun dealsFromTheLastThreeMatchesBeforeThisOne() {
        val deck = deck(match(0), match(10), match(20), match(30), match(40))
        assertEquals(listOf(1, 2, 3), deck.days())
        assertEquals(36, assertNotNull(deck).acts.size)
        assertEquals(listOf("cypher", "omen", "sova", "jett", "skye"), deck.agents)
        assertEquals(listOf("trapwire"), deck.acts.first().map { it.ability })
    }

    /** Nobody can change agents within a lobby. */
    @Test
    fun allRoundsNeedTheSameFiveAgents() {
        assertEquals(listOf(0, 2), deck(match(0), match(10, "killjoy"), match(20), match(30)).days())
        assertNull(deck(match(0), match(10), match(20, "killjoy", rounds = 11), match(30)), "eleven rounds with the agents they brought last are not enough to choose from")
        assertEquals(listOf("jett", "sova", "omen", "breach", "viper"), assertNotNull(deck(match(0), match(10, "killjoy"), match(20), side = Side.ATTACK)).agents)
    }

    @Test
    fun oldFilmAndOtherMapsDoNotCount() {
        assertNull(deck(match(0), match(Deck.WINDOW + 1)))
        assertEquals(listOf(0), deck(match(0), match(Deck.WINDOW)).days())
        assertEquals(listOf(0), deck(match(0), match(10, map = "bind"), match(20)).days())
        assertNull(deck(match(0)), "nothing was played before")
    }

    @Test
    fun everySeatOfADealtRoundIsKnown() {
        val film = Film(listOf(match(0), match(10)))
        val decks = Decks(film)
        val deck = assertNotNull(decks.of("blue", World.MAP, Side.DEFENSE, 1))
        val hand = deck.deal(emptyList(), 6)
        assertEquals(6, hand.cards.size)
        val seat = assertNotNull(decks.seat(deck.film[hand.cards.first()], Side.DEFENSE, "cypher"))
        assertEquals("trapwire", seat.setUp.single().ability)
        assertEquals(emptyList(), seat.orders, "they never move")
        assertEquals(listOf(World.MAP), film.matches.last().games.map { it.map })
        assertEquals(listOf("blue"), decks.teams(World.MAP, Side.DEFENSE))
    }
}

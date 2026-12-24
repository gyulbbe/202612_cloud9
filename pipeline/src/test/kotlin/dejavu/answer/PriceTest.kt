package dejavu.answer

import dejavu.engine.Edge
import kotlin.math.abs
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class PriceTest {
    private fun near(expected: Double, actual: Double, tolerance: Double) = assertTrue(abs(expected - actual) <= tolerance, "expected $expected but was $actual")

    /** [n] attacks of which [won] were won, spread over [games] games. */
    private fun attacks(site: String, into: Boolean, n: Int, won: Int, games: Int = 40) = List(n) { Attack(site, "$site-${it % games}", into, it < won) }

    @Test
    fun comparesLikeWithLike() {
        // Defenders set up on the site that is hard to attack anyway. The setup itself changes nothing.
        val hard = attacks("haven/A", true, 300, 120) + attacks("haven/A", false, 100, 40)
        val easy = attacks("haven/C", true, 100, 70) + attacks("haven/C", false, 300, 210)
        val price = assertNotNull(price(hard + easy))
        assertTrue(price.into.rate < price.away.rate - 0.1, "the raw numbers look terrible")
        near(0.0, price.edge.gain, 1e-9)
    }

    @Test
    fun findsARealCost() {
        val price = assertNotNull(price(attacks("haven/A", true, 400, 200) + attacks("haven/A", false, 400, 264)))
        near(-0.16, price.edge.gain, 1e-9)
        assertEquals(400, price.into.rounds)
        assertEquals(264, price.away.won)
    }

    @Test
    fun saysNothingAboutAHandfulOfRounds() {
        assertNull(price(attacks("haven/A", true, 40, 10) + attacks("haven/A", false, 40, 30)))
        assertNull(price(attacks("haven/A", true, 20, 0) + attacks("haven/A", false, 400, 300)), "one side is too small")
        assertNull(price(attacks("haven/A", true, 400, 200)), "nothing to compare with")
    }

    @Test
    fun roundsOfOneGameAreNotIndependentWitnesses() {
        val random = Random(4)
        // Twelve rounds of a game all end the same way: that is one observation, not twelve.
        fun league(size: Int) = List(960) { i ->
            val game = i / size
            Attack("haven/A", "g$game", into = game % 2 == 0, won = Random(game * 31 + size).nextBoolean())
        }.shuffled(random)
        val clustered = assertNotNull(price(league(12))).edge.error
        val independent = assertNotNull(price(league(1))).edge.error
        assertTrue(clustered > 2.5 * independent, "$clustered v $independent")
    }

    @Test
    fun aForecastCountsByHowSureItWas() {
        // Winning falls by exactly 20 points between "never" and "certainly".
        val sure = List(1_000) { Attack("haven/A", "g${it % 50}", (it % 5) / 4.0, it / 5 < 200 * (0.6 - 0.2 * (it % 5) / 4)) }
        near(-0.2, assertNotNull(price(sure)).edge.gain, 1e-9)
    }

    @Test
    fun aMapWithoutItsOwnRoundsUsesTheLeague() {
        fun of(gain: Double, error: Double) = Price(Edge(gain, error, 500), Record(250, 100), Record(250, 150))
        val answer = Answer("cypher", Tempo.FAST, of(-0.16, 0.02), mapOf("lotus" to of(-0.30, 0.05), "bind" to of(-0.05, 0.05), "haven" to of(-0.15, 0.05)), listOf(of(-0.15, 0.03), of(-0.17, 0.03)))
        assertEquals(-0.16, answer.on("ascent").gain)
        assertTrue(answer.on("lotus").gain in -0.30..-0.16, "a map is steadied by the league")
        assertTrue(answer.repeats)
    }
}

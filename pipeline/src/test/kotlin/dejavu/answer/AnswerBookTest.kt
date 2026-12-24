package dejavu.answer

import dejavu.Season
import dejavu.World
import dejavu.habit.Film
import dejavu.maps.Atlas
import dejavu.model.Cast
import kotlin.test.Test
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class AnswerBookTest {
    private val sites = Atlas[World.MAP].sites.map { it.at }

    /** Attackers win one round in four on the site that Cypher has set up, and three in four on the other one. */
    private val film = Film(
        List(100) { day ->
            World.series(day, List(4) { n ->
                val (guarded, attacked) = n % 2 to n / 2
                val lucky = (day + n) % 4 == 0
                World.round(
                    number = n + 2, attackersWon = if (guarded == attacked) lucky else !lucky,
                    casts = List(2) { Cast(5, -10f, "trapwire", sites[guarded], null) },
                    track = World.still { slot -> sites[if (slot < 5) attacked else 2] },
                )
            })
        },
    )
    private val book = AnswerBook(film)

    @Test
    fun runningIntoTheSetupHasAPrice() {
        val cypher = book.sentinels.single { it.subject == "cypher" && it.tempo == Tempo.FAST }
        assertTrue(cypher.proven && cypher.repeats)
        assertTrue(cypher.league.edge.gain in -0.55..-0.45, "was ${cypher.league.edge.gain}")
        assertTrue(book.sentinels.none { it.subject != "cypher" }, "nobody else set anything up")
    }

    @Test
    fun theLinesCanBeDrawnElsewhere() {
        assertTrue(assertNotNull(book.redrawn("cypher", second = 45)).edge.high < 0)
        assertNull(book.redrawn("cypher", buy = 30_000), "nobody carried that much")
        assertNull(book.redrawn("cypher", second = 0), "nobody was that early")
    }

    /** Season after season with a price as large as the one we found in the real league. */
    @Test
    fun theIntervalHoldsTheTruthAboutNineteenTimesOutOfTwenty() {
        val prices = List(40) { seed -> AnswerBook(Season.film(toll = 0.16, seed)).sentinels.single { it.subject == "cypher" && it.tempo == Tempo.FAST } }
        val held = prices.count { -0.16 in it.league.edge.low..it.league.edge.high }
        assertTrue(held in 35..40, "$held of 40")
        assertTrue(prices.count { it.proven } >= 35, "${prices.count { it.proven }} of 40")
    }

    @Test
    fun aPriceThatIsNotThereIsHardlyEverProven() {
        val fooled = (0 until 40).count { seed -> AnswerBook(Season.film(toll = 0.0, seed)).let { b -> (b.sentinels + b.abilities).any { it.proven } } }
        assertTrue(fooled <= 2, "$fooled of 40")
    }

    @Test
    fun aBookOnlyKnowsTheMatchesItMayLearnFrom() {
        assertTrue(AnswerBook(film, learnUntil = 10).sentinels.isEmpty(), "ten matches are not enough to say anything")
    }
}

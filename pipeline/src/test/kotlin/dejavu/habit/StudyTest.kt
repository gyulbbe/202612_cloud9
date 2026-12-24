package dejavu.habit

import dejavu.World
import dejavu.engine.Budget
import dejavu.engine.Money
import dejavu.maps.Atlas
import dejavu.model.Cast
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertSame
import kotlin.test.assertTrue

class StudyTest {
    private val site = Atlas[World.MAP].sites.first().at

    private fun round(number: Int, loadout: Int, vararg used: String) =
        World.round(number, players = World.players("red", "blue", loadout = loadout), casts = used.map { Cast(5, -10f, it, site, null) })

    /** Every third round is an eco, and on an eco nobody pays for a trip. The camera is free: it stands there three times out of four, rich or poor. */
    private val film = Film(
        List(120) { day ->
            World.series(day, List(6) { n ->
                val eco = n % 3 == 2
                round(n + 2, if (eco) 1_000 else 4_000, *listOfNotNull("spycam".takeIf { (day + n) % 4 != 0 }, "trapwire".takeIf { !eco }).toTypedArray())
            })
        },
    )

    private fun budgets(family: Family): Map<String, Budget> {
        val study = Study(film, emptyList())
        val pools = family.pools(film, film.matches.size)
        return study.budgets(pools, study.temperaments(pools, film.matches.size), film.matches.size)
    }

    @Test
    fun aTripIsMissingOnAnEcoAndACameraIsNot() {
        val learned = budgets(Families.SETUP_DEFENSE)
        val trip = learned.getValue("defense-setup/trapwire")
        val camera = learned.getValue("defense-setup/spycam")
        assertTrue(trip[Money.ECO] < -2.0, "was ${trip[Money.ECO]}")
        assertTrue(trip[Money.FULL] > 0.5, "was ${trip[Money.FULL]}")
        assertTrue(camera[Money.ECO] > -0.5, "was ${camera[Money.ECO]}")
    }

    @Test
    fun moneyDoesNotMoveWhatCostsNothing() {
        assertTrue(budgets(Families.GUARDS).values.isNotEmpty())
        budgets(Families.GUARDS).values.forEach { assertSame(Budget.INDIFFERENT, it) }
    }

    @Test
    fun knowingTheMoneyMakesTheMatchEasierToRead() {
        val editions = listOf(Edition(80 until 120))
        val r = Study(film, editions).grade(Families.SETUP_DEFENSE)
        assertTrue(r.live.skill > r.liveBaseline.skill + 0.2, "${r.live.skill} v ${r.liveBaseline.skill}")
        assertEquals(40 * 6 * 2, r.before.rounds, "one trip and one camera in every round")
    }
}

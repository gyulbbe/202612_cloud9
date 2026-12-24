package dejavu.engine

import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class BudgetTest {
    private fun near(expected: Double, actual: Double, tolerance: Double = 1e-9) =
        assertTrue(abs(expected - actual) <= tolerance, "expected $expected but was $actual")

    private val trip = Forecast(0.5, 0.2, 6.0, 40, 4)

    @Test
    fun whatCostsCreditsIsMissingOnAnEcoAndWhatIsFreeIsNot() {
        val trips = Budget.learn(List(600) { MoneyTally(Money.ECO, 0.5, seen = if (it % 7 == 0) 1 else 0, rounds = 1) } + List(60) { MoneyTally(Money.FULL, 0.5, 6, 10) })
        val camera = Budget.learn(List(60) { MoneyTally(Money.ECO, 0.5, seen = it % 2, rounds = 1) })
        near(0.15, trip.inRoundsWith(trips[Money.ECO]).probability, 0.02)
        near(0.60, trip.inRoundsWith(trips[Money.FULL]).probability, 0.01)
        near(0.50, trip.inRoundsWith(camera[Money.ECO]).probability, 0.01)
    }

    @Test
    fun aRareAbilityFollowsItsParentUntilItHasSomethingToSay() {
        val parent = Budget(listOf(-0.5, -1.5, 0.0, 0.1))
        assertEquals(-1.5, Budget.learn(emptyList(), parent)[Money.ECO])
        val few = Budget.learn(List(3) { MoneyTally(Money.ECO, 0.5, 1, 1) }, parent)
        assertTrue(few[Money.ECO] in -1.5..-0.5, "three rounds should not turn it around, was ${few[Money.ECO]}")
        val many = Budget.learn(List(400) { MoneyTally(Money.ECO, 0.5, 1, 2) }, parent)
        near(0.0, many[Money.ECO], 0.05)
    }

    @Test
    fun theLeagueAverageMovesWithTheForecast() {
        val eco = trip.inRoundsWith(-1.8)
        assertTrue(eco.league < trip.league && eco.probability < trip.probability)
        assertEquals(Verdict.NOISE, eco.verdict)
        assertEquals(trip, trip.inRoundsWith(0.0))
    }

    @Test
    fun aMissingTripOnAnEcoSaysLittle() {
        val eco = -1.8
        val drop = trip.probability - trip.afterRound(false, eco).probability
        val usual = trip.probability - trip.afterRound(false).probability
        assertTrue(drop > 0 && drop < usual / 3, "dropped $drop on an eco and $usual otherwise")
        assertTrue(trip.afterRound(true, eco).probability > trip.afterRound(true).probability, "seeing it on an eco says a lot")
    }

    @Test
    fun roundsWithoutAShiftCountLikeAnyOtherEvidence() {
        val one = listOf(true, false, true, true).fold(trip) { f, seen -> f.afterRound(seen) }
        val all = trip.afterSeeing(3, 4)
        near(all.probability, one.probability)
        near(all.certainty, one.certainty)
    }

    @Test
    fun aSurpriseNeverMakesUsCertain() {
        val f = Forecast(0.95, 0.5, 1.0, 40, 4).afterRound(true, -4.0)
        assertTrue(f.probability < 1.0)
        near(1.0, f.distribution(10).sum(), 1e-9)
    }
}

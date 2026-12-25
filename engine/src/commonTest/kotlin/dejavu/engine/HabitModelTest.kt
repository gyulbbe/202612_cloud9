package dejavu.engine

import kotlin.math.abs
import kotlin.math.ln
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class HabitModelTest {
    private val steady = Temperament(strength = 12.0, spread = 8.0, halfLifeDays = 365.0)

    private fun near(expected: Double, actual: Double, tolerance: Double = 1e-9) =
        assertTrue(abs(expected - actual) <= tolerance, "expected $expected but was $actual")

    @Test
    fun withoutHistoryTheForecastIsTheLeagueAverage() {
        val f = HabitModel.forecast(0.2, emptyList(), steady)
        near(0.2, f.probability)
        assertEquals(0, f.evidenceMatches)
    }

    @Test
    fun aHotStreakOnFilmIsPulledBackTowardsTheLeague() {
        // 10 of 12 on film is 83 %, but one match is little evidence.
        val f = HabitModel.forecast(0.2, listOf(MatchTally(10, 12, 0.0)), steady)
        assertTrue(f.probability > 0.2 && f.probability < 10.0 / 12, "was ${f.probability}")
    }

    @Test
    fun theWorkedExampleInTheMethodologyIsRight() {
        val wall = Temperament(strength = 2.0, spread = 32.0, halfLifeDays = 60.0)
        val film = listOf(MatchTally(11, 12, 14.0), MatchTally(11, 13, 27.0), MatchTally(4, 5, 34.0))
        near(7.7, HabitModel.worth(12, 14.0, wall), 0.05)
        near(7.0, HabitModel.worth(13, 27.0, wall), 0.05)
        near(3.0, HabitModel.worth(5, 34.0, wall), 0.05)
        near(0.79, HabitModel.forecast(0.10, film, wall).probability, 0.005)
    }

    @Test
    fun twelveMatchesConvinceMoreThanTwelveRoundsOfOneMatch() {
        val oneMatch = HabitModel.forecast(0.2, listOf(MatchTally(12, 12, 0.0)), steady)
        val manyMatches = HabitModel.forecast(0.2, List(12) { MatchTally(1, 1, 0.0) }, steady)
        assertTrue(manyMatches.probability > oneMatch.probability)
    }

    @Test
    fun oldEvidenceFades() {
        val fresh = HabitModel.forecast(0.1, listOf(MatchTally(12, 12, 0.0)), steady)
        val old = HabitModel.forecast(0.1, listOf(MatchTally(12, 12, 730.0)), steady)
        assertTrue(old.probability < fresh.probability)
    }

    @Test
    fun aForecastMayNotLookIntoTheFuture() {
        assertFailsWith<IllegalArgumentException> { MatchTally(1, 2, ageDays = -1.0) }
    }

    @Test
    fun seeingTheHabitRaisesTheForecastAndNotSeeingItLowersIt() {
        val f = HabitModel.forecast(0.3, listOf(MatchTally(6, 12, 10.0)), steady)
        assertTrue(f.afterSeeing(2, 2).probability > f.probability)
        assertTrue(f.afterSeeing(0, 2).probability < f.probability)
        near(f.probability, f.afterSeeing(0, 0).probability)
    }

    @Test
    fun updatingRoundByRoundEqualsUpdatingAtOnce() {
        val f = HabitModel.forecast(0.3, listOf(MatchTally(6, 12, 10.0)), steady)
        val stepwise = f.afterSeeing(1, 1).afterSeeing(0, 1).afterSeeing(1, 1)
        val atOnce = f.afterSeeing(2, 3)
        near(atOnce.probability, stepwise.probability)
        near(atOnce.certainty, stepwise.certainty)
    }

    @Test
    fun theDistributionAddsUpAndHasTheRightMean() {
        val f = HabitModel.forecast(0.35, listOf(MatchTally(9, 12, 30.0)), steady)
        val p = f.distribution(12)
        near(1.0, p.sum(), 1e-9)
        near(12 * f.probability, p.withIndex().sumOf { (k, v) -> k * v }, 1e-9)
    }

    @Test
    fun theRangeHoldsAtLeastTheRequestedMass() {
        val f = HabitModel.forecast(0.35, listOf(MatchTally(9, 12, 30.0)), steady)
        val p = f.distribution(12)
        assertTrue(f.range(12, 0.8).sumOf { p[it] } >= 0.8)
    }

    @Test
    fun verdictsFollowFixedCutOffs() {
        assertEquals(Verdict.LOCK, Verdict.of(0.70, 0.6))
        assertEquals(Verdict.LIKELY, Verdict.of(0.50, 0.5))
        assertEquals(Verdict.LEAN, Verdict.of(0.35, 0.1))
        assertEquals(Verdict.NOISE, Verdict.of(0.35, 0.3), "everyone does it this often")
        assertEquals(Verdict.NOISE, Verdict.of(0.29, 0.01))
    }

    @Test
    fun thePrintedPercentNeverContradictsTheWordNextToIt() {
        fun printed(p: Double) = Forecast(p, 0.1, 5.0, 0, 0).percent
        assertEquals(79, printed(0.786))
        assertEquals(69, printed(0.696), "70% would be a lock")
        assertEquals(70, printed(0.704))
        assertEquals(49, printed(0.499), "50% would be likely")
        assertEquals(29, printed(0.298), "30% would be on the list")
        for (i in 0..1000) Forecast(i / 1000.0, 0.1, 5.0, 0, 0).let { assertEquals(it.verdict, Verdict.of(it.percent / 100.0, 0.1), "$i") }
    }

    @Test
    fun somethingEverybodyDoesIsNotTheirOwnHabit() {
        fun own(p: Double, league: Double) = Forecast(p, league, 5.0, 0, 0).ownHabit
        assertTrue(own(0.79, 0.10))
        assertTrue(own(0.95, 0.78), "a lot more often than an already common thing")
        assertFalse(own(0.90, 0.88))
        assertFalse(own(0.40, 0.35))
    }

    @Test
    fun surpriseIsZeroWhenThePlayerIsJustLikeTheLeague() {
        near(0.0, Forecast(0.4, 0.4, 5.0, 0, 0).surprise(), 1e-12)
        assertTrue(Forecast(0.6, 0.1, 5.0, 0, 0).surprise() > Forecast(0.3, 0.1, 5.0, 0, 0).surprise())
    }

    @Test
    fun theFastLikelihoodDiffersFromTheExactOneByAConstantOnly() {
        fun gap(a: Double, b: Double) = ln(betaBinomial(12, a, b)[5]) - logLikelihood(5, 12, a, b)
        near(gap(1.0, 1.0), gap(0.3, 7.0), 1e-9)
        near(ln(792.0), gap(2.0, 3.0), 1e-9) // 12 choose 5
    }

    @Test
    fun zeroAlphaMeansTheHabitNeverAppears() {
        assertEquals(listOf(1.0, 0.0, 0.0), betaBinomial(2, 0.0, 3.0).toList())
    }

    @Test
    fun zeroBetaMeansTheHabitAlwaysAppears() {
        assertEquals(listOf(0.0, 0.0, 1.0), betaBinomial(2, 3.0, 0.0).toList())
    }

    @Test
    fun invalidBetaBinomialParametersAreRejected() {
        assertFailsWith<IllegalArgumentException> { betaBinomial(2, -1.0, 3.0) }
        assertFailsWith<IllegalArgumentException> { betaBinomial(2, 3.0, -1.0) }
        assertFailsWith<IllegalArgumentException> { betaBinomial(2, 0.0, 0.0) }
    }
}

package dejavu.engine

import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class ScoringTest {
    private fun near(expected: Double, actual: Double, tolerance: Double = 1e-9) =
        assertTrue(abs(expected - actual) <= tolerance, "expected $expected but was $actual")

    @Test
    fun theLeagueForecastHasNoSkillAgainstItself() {
        val s = Scorecard()
        s.add(0.3, 0.3, 4, 12)
        near(0.0, s.skill)
    }

    @Test
    fun aPerfectForecastHasFullSkillAndABadOneIsNegative() {
        near(1.0, Scorecard().apply { add(1.0, 0.3, 12, 12) }.skill)
        assertTrue(Scorecard().apply { add(0.9, 0.3, 0, 12) }.skill < 0)
    }

    @Test
    fun scorecardsCanBeMerged() {
        val a = Scorecard().apply { add(0.6, 0.3, 7, 12) }
        val b = Scorecard().apply { add(0.2, 0.3, 1, 12) }
        val both = Scorecard().apply { add(0.6, 0.3, 7, 12); add(0.2, 0.3, 1, 12) }
        a.add(b)
        near(both.skill, a.skill)
        assertEquals(24, a.rounds)
    }

    @Test
    fun aSkillIsAsCertainAsTheMatchesBehindItAgree() {
        fun card(vararg seen: Int) = Scorecard().apply { seen.forEachIndexed { match, n -> add(0.6, 0.3, n, 12, match) } }
        near(0.0, card(7, 7, 7, 7).uncertainty)
        val split = card(12, 0, 12, 0)
        assertTrue(split.uncertainty > 0.3, "was ${split.uncertainty}")
        val long = card(*IntArray(100) { if (it % 2 == 0) 12 else 0 })
        near(split.skill, long.skill)
        near(split.uncertainty / 5, long.uncertainty, 0.01 + split.uncertainty / 30)
        assertTrue(card(7).uncertainty.isInfinite(), "one match says nothing about the next")
    }

    @Test
    fun roundsOfOneMatchCountAsOnePieceOfEvidence() {
        val apart = Scorecard().apply { repeat(24) { add(0.6, 0.3, it % 2, 1, match = it) } }
        val together = Scorecard().apply { repeat(24) { add(0.6, 0.3, it % 2, 1, match = it / 12) } }
        near(apart.skill, together.skill)
        near(0.0, together.uncertainty, 1e-9)
        assertTrue(apart.uncertainty > 0.1)
    }

    @Test
    fun calibrationPutsForecastsInTheRightBin() {
        val c = Calibration()
        c.add(0.70, 8, 10)
        c.add(0.74, 6, 10)
        val bin = c.bins.single { it.rounds > 0 }
        near(0.7, bin.from)
        near(0.72, bin.said)
        near(0.70, bin.was)
        near(0.02, c.error)
        c.add(1.0, 5, 5)
        assertEquals(5, c.bins.last().rounds)
    }

    @Test
    fun aSmallSampleIsPulledTowardsItsParentGroup() {
        val parent = Edge(-0.10, 0.01, 4000)
        val noisy = Edge(0.20, 0.15, 40)
        val shrunk = noisy.shrunkTo(parent, between = 0.03)
        assertTrue(shrunk.gain < 0.0, "was ${shrunk.gain}")
        assertTrue(shrunk.error < noisy.error)
        val precise = Edge(0.05, 0.005, 90000).shrunkTo(parent, between = 0.03)
        assertTrue(precise.gain > 0.03)
    }

    @Test
    fun theIntervalLeavesOutOneChanceInTwenty() {
        val edge = Edge(-0.16, 0.025, 2283)
        near(-0.209, edge.low, 1e-3)
        near(-0.111, edge.high, 1e-3)
        near(0.05, Edge(Z95 * 0.025, 0.025, 2283).luck, 1e-4)
    }

    @Test
    fun luckShrinksAsTheGainOutgrowsItsError() {
        near(1.0, Edge(0.0, 0.03, 2000).luck, 1e-6)
        near(0.05, Edge(-1.96 * 0.03, 0.03, 2000).luck, 1e-3)
        assertTrue(Edge(-0.16, 0.03, 2000).luck < 1e-6)
    }

    @Test
    fun oneCertainFindingSurvivesManyQuestionsButABorderlineOneDoesNot() {
        val noise = List(38) { Edge(0.01 * (it % 3), 0.03, 500) }
        val kept = survivors(listOf(Edge(-0.16, 0.025, 2283), Edge(0.06, 0.03, 500)) + noise)
        assertTrue(kept[0])
        assertFalse(kept.drop(1).any { it })
    }

    @Test
    fun nothingSurvivesWhenThereIsNothingToFind() {
        assertFalse(survivors(List(20) { Edge(0.02, 0.03, 500) }).any { it })
        assertTrue(survivors(emptyList()).isEmpty())
    }

    @Test
    fun spreadBetweenGroupsIgnoresTheirNoise() {
        near(0.0, spreadBetween(List(6) { Edge(0.05, 0.04, 300) }), 1e-12)
        val apart = listOf(-0.2, -0.1, 0.0, 0.1, 0.2).map { Edge(it, 0.001, 9000) }
        near(0.158, spreadBetween(apart), 0.001)
    }
}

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
    fun anEdgeIsProvenOnlyWhenTheIntervalExcludesZero() {
        assertTrue(Edge(-0.16, 0.03, 2000).proven)
        assertFalse(Edge(-0.03, 0.03, 2000).proven)
        near(0.95, normalCdf(1.6448536), 1e-6)
        near(0.5, normalCdf(0.0), 1e-6)
    }
}

package dejavu.export

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class ScoresTest {
    private fun spot(p: Double, actual: String?, verdict: String = "LOCK") =
        SpotDto("defense-setup", "p1", "viper", "toxic-screen", "B Site", 0, 0, null, p, 0.1, 9.0, 40, 4, 0.9, verdict, emptyList(), actual)

    private fun fixture(vararg defense: SpotDto): FixtureDto {
        val map = MapBriefDto("haven", 4, emptyList(), SideDto(emptyList(), emptyList()), SideDto(defense.toList(), emptyList()), emptyList())
        return FixtureDto(MatchDto("m1", "2025-08-29", "Cup", listOf("a", "b"), listOf("haven")), listOf(BriefDto("a", emptyList(), emptyList(), listOf(map, map), emptyList(), emptyList())), emptyList())
    }

    @Test
    fun aBriefIsHeldToWhatItPromisedOverAllMaps() {
        val score = fixture(spot(0.75, "1101"), spot(0.5, "0-1-")).scores().single()
        assertEquals("m1" to "a", score.match to score.team)
        assertEquals(2 * (0.75 * 4 + 0.5 * 2), score.expected, "rounds in which the question did not come up do not count")
        assertEquals(2 * (3 + 1), score.actual)
    }

    @Test
    fun warningsAndAgentsNobodyPickedAreNoPromises() {
        assertTrue(fixture(spot(0.2, "1111", verdict = "TRAP"), spot(0.8, null)).scores().isEmpty())
    }
}

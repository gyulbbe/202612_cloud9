package dejavu.export

import dejavu.engine.Verdict
import kotlin.test.Test
import kotlin.test.assertEquals

class ScoresTest {
    private fun spot(p: Double, actual: String?, kind: Kind = Kind.OWN) = SpotDto(
        family = "defense-setup", player = "p1", agent = "viper", pick = 0.9, what = "toxic-screen", place = "B Site", x = 0, y = 0, p = p, league = 0.1,
        certainty = 9.0, rounds = 40, matches = 4, film = 0.9, fades = 60, kind = kind.id, verdict = Verdict.of(p, 0.1).name, tape = emptyList(), actual = actual,
    )

    private fun fixture(vararg defense: SpotDto): FixtureDto {
        val map = MapBriefDto("haven", 4, emptyList(), SideDto(emptyList(), emptyList()), SideDto(defense.toList(), emptyList()), emptyList())
        return FixtureDto(MatchDto("m1", "2025-08-29", "Cup", listOf("a", "b"), listOf("haven")), listOf(BriefDto("a", emptyList(), emptyList(), listOf(map, map), emptyList(), emptyList())), emptyList())
    }

    @Test
    fun aBriefIsHeldToWhatItPromisedOverAllMaps() {
        val score = fixture(spot(0.75, "1101"), spot(0.5, "0-1-")).scores().single()
        assertEquals("m1" to "a", score.match to score.team)
        assertEquals(2 * 4, score.film, "earlier matches on both maps")
        assertEquals(4, score.habits)
        assertEquals(2 * (0.75 * 4 + 0.5 * 2), score.expected, "rounds in which the question did not come up do not count")
        assertEquals(2 * (3 + 1), score.actual)
    }

    @Test
    fun aHabitOfAnAgentNobodyPickedIsPrintedButNotGraded() {
        val score = fixture(spot(0.8, null)).scores().single()
        assertEquals(2, score.habits)
        assertEquals(0.0, score.expected)
    }

    @Test
    fun onlyNumberedHabitsArePromises() {
        val score = fixture(spot(0.2, "1111", Kind.TRAP), spot(0.8, "1111", Kind.STANDARD), spot(0.6, "1", Kind.PLANT)).scores().single()
        assertEquals(0, score.habits)
        assertEquals(0, score.actual)
    }
}

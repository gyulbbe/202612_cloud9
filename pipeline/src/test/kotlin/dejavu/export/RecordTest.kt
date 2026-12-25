package dejavu.export

import dejavu.Season
import dejavu.habit.Edition
import dejavu.habit.Film
import dejavu.model.Side
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** The proof page says how often we are right. Here it has to say so about a season of which we know the truth. */
class RecordTest {
    private fun assertNear(expected: Double, actual: Double, within: Double, what: String) = assertTrue(abs(expected - actual) <= within, "$what: expected $expected, but was $actual")

    @Test
    fun findsWhatIsTrueAndNothingElse() {
        fun skill(family: String) = record.families.single { it.id == family }.skill
        val lock = record.words.single { it.word == "LOCK" }
        assertNear(0.75, lock.said, 0.03, "three rounds of four, we said")
        assertNear(0.75, lock.was, 0.03, "three rounds of four, it happened")
        assertTrue(skill("defense-operator-buyer") > 0.99, "it is always the same player")
        assertNear(0.0, skill("attacked-site"), 0.01, "a roll of the dice")
        assertNear(0.0, skill("attack-first-death"), 0.01, "a roll of the dice")
        assertNear(0.5, record.tellSkill, 0.05, "every other attack gives itself away")

        val cypher = record.answers.single { it.subject == "cypher" && it.tempo == "first 35 s" }
        assertTrue(cypher.proven)
        assertNear(-Season.TOLL, cypher.gain, 1.5 * (cypher.high - cypher.gain), "the price of the traps, give or take three standard errors")
        assertTrue(record.trial.high < 0 && record.liveTrial.high < 0, "whoever had listened to us would have won more rounds")
    }

    @Test
    fun findsNoPriceWhereThereIsNone() {
        val r = Season.film(toll = 0.0).let { Record.of(it, dto = dto(it)) }
        assertEquals(emptyList(), (r.answers + r.hunches).filter { it.proven }.map { it.subject })
        assertTrue(r.trial.low < 0 && r.trial.high > 0, "${r.trial.low} to ${r.trial.high}")
        assertNear(0.75, r.words.single { it.word == "LOCK" }.was, 0.03, "the habits are the same")
    }

    @Test
    fun knowsWhatMoneyDoes() {
        val eco = record.money.single { it.money == "ECO" }
        assertTrue(eco.said > eco.was + 0.15, "nobody pays for traps on an eco")
        assertNear(eco.was, eco.knowing, 0.03, "with the money in mind we know it")
    }

    /** Two programs count here: one goes through the forecasts, the other one reads the printed briefs. */
    @Test
    fun gradesExactlyWhatTheBriefsPrint() {
        val graded = Edition.rolling(film).first().learnUntil until film.matches.size
        val briefs = Briefs(film, Rosters(film), graded.toSet(), emptySet(), dto = dto(film))
        val grades = record.grades.associateBy { it.match.id }
        for (m in graded) {
            val printed = briefs.fixture(m).scores()
            val grade = grades.getValue(film.matches[m].id)
            assertEquals(printed.sumOf { it.actual }, grade.actual, "seen in match $m")
            assertNear(printed.sumOf { it.expected }, grade.expected, 0.05, "expected in match $m")
        }
    }

    /** The picture of what they did, which the brief starts from. */
    @Test
    fun theReelCountsEveryUseOnce() {
        val rounds = film.clips.filter { it.game.map == "bind" && (it.round.attackers == "red" || it.round.defenders == "red") }
        val reel = Reels.of(film, Rosters(film), "red", dto(film)).single { it.map == "bind" }
        val used = rounds.sumOf { c -> c.round.casts.count { it.slot in (if (c.round.attackers == "red") Side.ATTACK else Side.DEFENSE).slots } }
        assertEquals(used, reel.casts.n.sum())
        assertEquals(rounds.size, reel.rounds.sumOf { it.sum() })
        assertEquals(rounds.size, reel.kills.n.sum(), "one kill for each side in every round")
        assertEquals(setOf("red 3"), reel.operator.player.map { reel.players[it].name }.toSet())
        assertEquals(rounds.map { it.series.id }.distinct(), reel.matches.map { it.id })
    }

    private companion object {
        val film by lazy { Season.film() }
        val record by lazy { Record.of(film, dto = dto(film)) }

        fun dto(film: Film): (Int) -> MatchDto = { i -> film.matches[i].let { m -> MatchDto(m.id, "day $i", m.event, m.teams.map { it.id }, m.games.map { it.map }) } }
    }
}

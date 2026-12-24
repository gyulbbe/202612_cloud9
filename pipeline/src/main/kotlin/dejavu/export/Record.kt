package dejavu.export

import dejavu.answer.Advice
import dejavu.answer.Answer
import dejavu.answer.AnswerBook
import dejavu.answer.Price
import dejavu.answer.TellBook
import dejavu.engine.Calibration
import dejavu.engine.Verdict
import dejavu.habit.Edition
import dejavu.habit.Families
import dejavu.habit.FamilyResult
import dejavu.habit.Film
import dejavu.habit.Study
import dejavu.store.parMap
import kotlinx.serialization.Serializable
import java.util.concurrent.CompletableFuture

@Serializable
class BinDto(val said: Double, val was: Double, val rounds: Int)

/** How well one kind of tendency carries over to the next match. Skills are shares of the league average's error. */
@Serializable
class FamilyDto(
    val id: String,
    val title: String,
    val skill: Double,
    val live: Double,
    val film: Double,
    val rounds: Int,
    val error: Double,
    val bins: List<BinDto>,
    val filmBins: List<BinDto>,
)

@Serializable
class AnswerDto(
    val subject: String,
    val tempo: String,
    val gain: Double,
    val low: Double,
    val high: Double,
    val halves: List<Double?>,
    val into: Double,
    val intoRounds: Int,
    val away: Double,
    val awayRounds: Int,
    val proven: Boolean,
    val maps: Map<String, Double>,
)

/** All habits we would have printed with this word, and how often they came true. */
@Serializable
class WordDto(val verdict: String, val habits: Int, val rounds: Int, val said: Double, val was: Double, val inRange: Double)

/** One graded match: how many times the printed habits should have shown up, and how many times they did. */
@Serializable
class GradeDto(val match: MatchDto, val habits: Int, val expected: Double, val actual: Int)

@Serializable
class TrialDto(val gain: Double, val low: Double, val high: Double, val rounds: Int)

@Serializable
class RecordDto(
    val matches: Int,
    val games: Int,
    val rounds: Int,
    val casts: Int,
    val teams: Int,
    val from: String,
    val to: String,
    val gradedFrom: String,
    val gradedMatches: Int,
    val families: List<FamilyDto>,
    val words: List<WordDto>,
    /** What counting film calls "70 to 80 %" for the same kinds of habits, and how often that happened in the next match. */
    val filmSays: BinDto,
    val grades: List<GradeDto>,
    val asked: Int,
    val answers: List<AnswerDto>,
    /** Share of the error of the plain site split that reading the opening utility removes, on unseen matches. */
    val tellSkill: Double,
    /** Early attacks into a Cypher setup we expected (at least even odds), against early attacks elsewhere. */
    val trial: TrialDto,
)

/** League-wide proof that the forecasts and the answers hold up. Only aggregates, so it can be published. */
object Record {
    fun of(film: Film, dto: (Int) -> MatchDto): RecordDto {
        val editions = Edition.rolling(film)
        val study = Study(film, editions)
        val words = Words()
        val advice = CompletableFuture.supplyAsync { Advice(film, study) }
        val answers = CompletableFuture.supplyAsync { AnswerBook(film) }
        val half = film.cut(0.5)
        val tells = CompletableFuture.supplyAsync { TellBook(film, half).grade(half until film.matches.size).first.skill }
        val families = Families.ALL.parMap { family -> study.grade(family) { p -> if (family.id in PRINTED) words.add(p) } }
        val book = answers.get()
        val first = editions.first().learnUntil
        return RecordDto(
            matches = film.matches.size, games = film.matches.sumOf { it.games.size }, rounds = film.clips.size, casts = film.clips.sumOf { it.round.casts.size },
            teams = film.matches.flatMap { m -> m.teams.map { it.id } }.distinct().size,
            from = dto(0).date, to = dto(film.matches.size - 1).date, gradedFrom = dto(first).date, gradedMatches = film.matches.size - first,
            families = families.map(::family), words = words.summary(), filmSays = filmSays(families), grades = words.byMatch(dto),
            asked = book.asked, answers = (book.sentinels + book.abilities).map(::answer),
            tellSkill = r3(tells.get()), trial = trial(checkNotNull(advice.get().atEvenOdds)),
        )
    }

    /** Habits that end up on the brief as a numbered spot. */
    private val PRINTED = setOf(Families.SETUP_DEFENCE.id, Families.SETUP_ATTACK.id, Families.PLANTS.id)

    private class Tally { var habits = 0; var rounds = 0; var expected = 0.0; var seen = 0; var inRange = 0 }

    private class Words {
        private val byVerdict = HashMap<Verdict, Tally>()
        private val byMatch = HashMap<Int, Tally>()

        @Synchronized
        fun add(p: dejavu.habit.Preview) {
            val rounds = p.line.rounds.size
            for (h in p.pool.habits.indices) {
                val f = p.forecasts[h]
                if (f.verdict == Verdict.NOISE) continue
                for (t in listOf(byVerdict.getOrPut(f.verdict) { Tally() }, byMatch.getOrPut(p.line.match) { Tally() })) {
                    t.habits++
                    t.rounds += rounds
                    t.expected += f.probability * rounds
                    t.seen += p.line.seen[h]
                    if (p.line.seen[h] in f.range(rounds)) t.inRange++
                }
            }
        }

        fun summary(): List<WordDto> = byVerdict.toSortedMap(compareBy { it.ordinal }).map { (v, t) ->
            WordDto(v.name, t.habits, t.rounds, r3(t.expected / t.rounds), r3(t.seen.toDouble() / t.rounds), r3(t.inRange.toDouble() / t.habits))
        }

        fun byMatch(dto: (Int) -> MatchDto): List<GradeDto> = byMatch.toSortedMap().map { (m, t) -> GradeDto(dto(m), t.habits, r3(t.expected), t.seen) }
    }

    private fun filmSays(families: List<FamilyResult>): BinDto {
        val bins = families.filter { it.family.id in PRINTED }.map { r -> r.filmCalibration.bins.first { it.from == 0.7 } }
        val rounds = bins.sumOf { it.rounds }
        return BinDto(r3(bins.sumOf { it.said * it.rounds } / rounds), r3(bins.sumOf { it.was * it.rounds } / rounds), rounds)
    }

    private fun family(r: FamilyResult) = FamilyDto(
        r.family.id, r.family.title, r3(r.before.skill), r3(r.live.skill), r3(r.film.skill), r.before.rounds, r3(r.calibration.error), bins(r.calibration), bins(r.filmCalibration),
    )

    private fun bins(c: Calibration) = c.bins.map { BinDto(r3(it.said), r3(it.was), it.rounds) }

    private fun answer(a: Answer) = AnswerDto(
        a.subject, a.tempo.label, r3(a.league.edge.gain), r3(a.league.edge.low), r3(a.league.edge.high), a.halves.map { h -> h?.let { r3(it.edge.gain) } },
        r3(a.league.into.rate), a.league.into.rounds, r3(a.league.away.rate), a.league.away.rounds, a.proven, a.byMap.keys.sorted().associateWith { r3(a.on(it).gain) },
    )

    private fun trial(p: Price) = TrialDto(r3(p.edge.gain), r3(p.edge.low), r3(p.edge.high), p.edge.rounds)
}

package dejavu.export

import dejavu.answer.Advice
import dejavu.answer.Answer
import dejavu.answer.AnswerBook
import dejavu.answer.Hunches
import dejavu.answer.Price
import dejavu.answer.TellBook
import dejavu.engine.Calibration
import dejavu.engine.Money
import dejavu.engine.Verdict
import dejavu.engine.Z95
import dejavu.habit.Edition
import dejavu.habit.Families
import dejavu.habit.FamilyResult
import dejavu.habit.Film
import dejavu.habit.Preview
import dejavu.habit.Study
import dejavu.model.Round
import dejavu.model.Side
import dejavu.rehearse.Decks
import dejavu.store.parMap
import java.util.concurrent.CompletableFuture

/** League-wide proof that the forecasts and the answers hold up. Only aggregates, so it can be published. */
object Record {
    fun of(film: Film, decks: Decks = Decks(film), dto: (Int) -> MatchDto): RecordDto {
        val editions = Edition.rolling(film)
        val study = Study(film, editions)
        val advice = CompletableFuture.supplyAsync { Advice(film, study) }
        val answers = CompletableFuture.supplyAsync { AnswerBook(film) }
        val hunches = answers.thenApplyAsync { Hunches(film, study, it, editions).all }
        val practice = CompletableFuture.supplyAsync { Coverage(film, Rosters(film), decks).dto() }
        val half = film.cut(0.5)
        val tells = CompletableFuture.supplyAsync { TellBook(film, half).grade(half until film.matches.size).first.skill }
        val lineups = ArrayList<Preview>()
        val agents = study.grade(Families.AGENTS) { lineups += it }
        val picks = Picks(lineups)
        val words = Words(film, picks)
        val families = listOf(agents) + (Families.ALL - Families.AGENTS).parMap { family -> study.grade(family) { p -> if (family.id in PRINTED) words.add(p) } }
        val book = answers.get()
        val first = editions.first().learnUntil
        return RecordDto(
            matches = film.matches.size, games = film.matches.sumOf { it.games.size }, rounds = film.clips.size, casts = film.clips.sumOf { it.round.casts.size },
            teams = film.matches.flatMap { m -> m.teams.map { it.id } }.distinct().size,
            from = dto(0).date, to = dto(film.matches.size - 1).date, gradedFrom = dto(first).date, gradedMatches = film.matches.size - first,
            families = families.map(::family), words = words.numbered(), rest = words.rest(), money = words.byMoney(), again = words.again(), filmSays = filmSays(families), grades = words.byMatch(dto),
            asked = book.asked, answers = (book.sentinels + book.abilities).map(::answer), hunches = hunches.get().map(::answer),
            tellSkill = r3(tells.get()),
            lines = LINES.map { line(it, book.redrawn("cypher", second = it)) }, buys = BUYS.map { line(it, book.redrawn("cypher", buy = it)) },
            radii = RADII.parMap { radius(it, study, Words(film, picks)) },
            trial = trial(checkNotNull(advice.get().eveningBefore)), liveTrial = trial(checkNotNull(advice.get().duringTheMatch)), practice = practice.get(),
        )
    }

    /** Other places where "early" could have ended, and other ideas of a full buy. */
    private val LINES = listOf(25, 30, 35, 40, 45)
    private val BUYS = listOf(15_000, 18_000, 20_000, 22_000)

    /** Other distances, in meters, at which two uses could have counted as the same. */
    private val RADII = listOf(2, 3, 4)

    private fun line(at: Int, p: Price?): LineDto = checkNotNull(p).edge.let { LineDto(at, r3(it.gain), r3(it.low), r3(it.high), it.rounds) }

    private fun radius(meters: Int, study: Study, words: Words): RadiusDto {
        val (defense, attack) = listOf(Families.SETUP_DEFENSE, Families.SETUP_ATTACK).parMap { study.grade(it.within(meters * 100f), words::add).before.skill }
        val all = words.numbered()
        val rounds = all.sumOf { it.rounds }
        return RadiusDto(meters, r3(defense), r3(attack), all.sumOf { it.habits }, r3(all.sumOf { it.said * it.rounds } / rounds), r3(all.sumOf { it.was * it.rounds } / rounds))
    }

    /** Habits that end up on the brief as a spot. */
    private val PRINTED = setOf(Families.SETUP_DEFENSE.id, Families.SETUP_ATTACK.id, Families.PLANTS.id)

    private class Tally {
        var habits = 0
        var rounds = 0
        var film = 0.0
        var expected = 0.0
        var seen = 0
        var inRange = 0

        fun add(p: Preview, h: Int) {
            val n = p.line.rounds.size
            val f = p.forecasts[h]
            habits++
            rounds += n
            film += p.filmRates[h] * n
            expected += f.probability * n
            seen += p.line.seen[h]
            if (p.line.seen[h] in f.range(n)) inRange++
        }

        fun summary(word: String) =
            WordDto(word, habits, rounds, r3(film / rounds), r3(expected / rounds), r3(seen.toDouble() / rounds), r3(inRange.toDouble() / habits))
    }

    /** The numbered utility habits in one kind of round: said for any round, said for this kind, and seen. */
    private class Purse {
        var rounds = 0
        var said = 0.0
        var knowing = 0.0
        var seen = 0
    }

    /** How often something seen in one round was seen in the next. */
    private class Repeat {
        var chances = 0
        var again = 0
        val rate: Double get() = again.toDouble() / chances
    }

    /** Everything the briefs of all graded matches would have said, held against what happened. */
    private class Words(private val film: Film, private val picks: Picks) {
        private val purses = Money.entries.associateWith { Purse() }
        private val won = Repeat()
        private val lost = Repeat()
        private val numbered = HashMap<Verdict, Tally>()
        private val rest = HashMap<Kind, Tally>()
        private val byMatch = HashMap<Int, Tally>()

        @Synchronized
        fun add(p: Preview) {
            if (!picks.isWorthSaying(p)) return
            val rounds = if (p.pool.key.ability == null || p.pool.key.agent == null) null else rounds(p)
            for (h in p.pool.habits.indices) {
                val f = p.forecasts[h]
                val kind = Kind.of(p.pool.key.family, f, p.filmRates[h]) ?: continue
                if (kind == Kind.OWN) {
                    numbered.getOrPut(f.verdict) { Tally() }.add(p, h)
                    byMatch.getOrPut(p.line.match) { Tally() }.add(p, h)
                    rounds?.let { purses(p, h, it); repeats(p, h, it) }
                } else {
                    rest.getOrPut(kind) { Tally() }.add(p, h)
                }
            }
        }

        private fun rounds(p: Preview): List<Round> {
            val all = film.matches[p.line.match].games.first { it.map == p.pool.key.map }.rounds.associateBy { it.number }
            return p.line.numbers.map(all::getValue)
        }

        private fun purses(p: Preview, h: Int, rounds: List<Round>) = rounds.forEachIndexed { i, round ->
            val money = round.money(p.pool.key.side!!)
            val f = p.forecasts[h]
            with(purses.getValue(money)) {
                this.rounds++
                said += f.probability
                knowing += f.inRoundsWith(p.budget[money]).probability
                if (p.line.shows(h, i)) seen++
            }
        }

        /** Only from one full buy to the next, or else money would look like a change of mind. */
        private fun repeats(p: Preview, h: Int, rounds: List<Round>) {
            val side = p.pool.key.side!!
            for (i in 1 until rounds.size) {
                val (before, now) = rounds[i - 1] to rounds[i]
                if (!p.line.shows(h, i - 1) || now.number != before.number + 1 || listOf(before, now).any { it.money(side) != Money.FULL }) continue
                with(if (before.attackersWon == (side == Side.ATTACK)) won else lost) {
                    chances++
                    if (p.line.shows(h, i)) again++
                }
            }
        }

        fun byMoney(): List<MoneyDto> = purses.map { (m, b) -> MoneyDto(m.name, b.rounds, r3(b.said / b.rounds), r3(b.knowing / b.rounds), r3(b.seen.toDouble() / b.rounds)) }
        fun again() = AgainDto(r3(won.rate), won.chances, r3(lost.rate), lost.chances)

        fun numbered(): List<WordDto> = numbered.toSortedMap().map { (v, t) -> t.summary(v.name) }
        fun rest(): List<WordDto> = rest.toSortedMap().map { (k, t) -> t.summary(k.id) }

        fun byMatch(dto: (Int) -> MatchDto): List<GradeDto> = byMatch.toSortedMap().map { (m, t) -> GradeDto(dto(m), t.habits, r3(t.expected), t.seen) }
    }

    private fun filmSays(families: List<FamilyResult>): BinDto {
        val bins = families.filter { it.family.id in PRINTED }.map { r -> r.filmCalibration.bins.first { it.from == 0.7 } }
        val rounds = bins.sumOf { it.rounds }
        return BinDto(r3(bins.sumOf { it.said * it.rounds } / rounds), r3(bins.sumOf { it.was * it.rounds } / rounds), rounds)
    }

    private fun family(r: FamilyResult) = FamilyDto(
        r.family.id, r.family.title, r3(r.before.skill), r3(r.live.skill), r3(r.film.skill), r3(Z95 * r.before.uncertainty), r3(Z95 * r.film.uncertainty), r.before.rounds, r3(r.calibration.error), bins(r.calibration), bins(r.filmCalibration),
    )

    private fun bins(c: Calibration) = c.bins.map { BinDto(r3(it.said), r3(it.was), it.rounds) }

    private fun answer(a: Answer) = AnswerDto(
        a.subject, a.tempo.label, r3(a.league.edge.gain), r3(a.league.edge.low), r3(a.league.edge.high), a.halves.map { h -> h?.let { r3(it.edge.gain) } },
        r3(a.league.into.rate), a.league.into.rounds, r3(a.league.away.rate), a.league.away.rounds, a.proven, a.byMap.keys.sorted().associateWith { r3(a.on(it).gain) },
    )

    private fun trial(p: Price) = TrialDto(r3(p.edge.gain), r3(p.edge.low), r3(p.edge.high), p.edge.rounds)
}

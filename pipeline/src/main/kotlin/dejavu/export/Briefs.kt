package dejavu.export

import dejavu.answer.AnswerBook
import dejavu.answer.TellBook
import dejavu.answer.Tempo
import dejavu.answer.attackedAt
import dejavu.answer.attackedSite
import dejavu.engine.Budget
import dejavu.engine.Money
import dejavu.habit.Clip
import dejavu.habit.Edition
import dejavu.habit.Families
import dejavu.habit.Family
import dejavu.habit.Film
import dejavu.habit.Line
import dejavu.habit.Preview
import dejavu.habit.Study
import dejavu.habit.Walk
import dejavu.maps.Atlas
import dejavu.maps.screenX
import dejavu.maps.screenY
import dejavu.model.Side
import dejavu.rehearse.Expected
import dejavu.rehearse.Grounds
import dejavu.store.parMap
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.roundToInt

/** Who played for whom, match by match. */
class Rosters(film: Film) {
    private val teams: List<Map<String, String>> = film.matches.map { m ->
        buildMap { for (g in m.games) g.rounds.first().let { r -> Side.entries.forEach { s -> s.slots.forEach { put(r.players[it].id, r.team(s)) } } } }
    }
    private val names = HashMap<String, String>().also { n -> film.clips.forEach { c -> c.round.players.forEach { n[it.id] = it.name } } }
    private val lastMatch = HashMap<String, Int>().also { l -> film.matches.forEachIndexed { i, m -> m.teams.forEach { l[it.id] = i } } }

    fun name(player: String): String = names.getValue(player)

    fun lastMatch(team: String): Int = lastMatch.getValue(team)

    /** Whom [player] played for in [match]. */
    fun team(player: String, match: Int): String = teams[match].getValue(player)

    /** The team's players in [match]; for a match that is still to come, the five who played last. */
    fun of(team: String, match: Int): List<String> {
        val known = if (match < teams.size) match else lastMatch.getValue(team)
        return teams[known].filterValues { it == team }.keys.toList()
    }
}

/**
 * Writes the briefs for [fixtures]: past matches, as they would have looked the evening before to somebody who knew the
 * line-ups and the maps, and for every team in [upcoming] the match that has not been played yet.
 */
class Briefs(
    private val film: Film,
    private val rosters: Rosters,
    fixtures: Set<Int>,
    private val upcoming: Set<String>,
    private val grounds: Grounds = Grounds(film),
    private val rehearsals: Rehearsals? = null,
    private val dto: (Int) -> MatchDto,
) {
    private val next = film.matches.size
    private val uses = Uses(film)
    private val rounds = film.clips.groupBy { it.match }
    private val issued = ConcurrentHashMap<Triple<Int, String, Family>, MutableList<Preview>>()
    private val tells = ConcurrentHashMap<Int, TellBook>()
    private val answers = ConcurrentHashMap<Int, AnswerBook>()
    private val defaults = ConcurrentHashMap<Int, Defaults>()
    private val editionOf: Map<Int, Edition>

    init {
        val editions = Edition.rolling(film) + Edition(next..next)
        editionOf = editions.flatMap { e -> e.window.map { it to e } }.toMap()
        val study = Study(film, editions)
        val wanted = fixtures + next
        editions.filter { e -> e.window.any { it in wanted } }.parMap { edition ->
            tells[edition.learnUntil] = TellBook(film, edition.learnUntil)
            answers[edition.learnUntil] = AnswerBook(film, edition.learnUntil)
            val setups = SETUPS.associateWith { it.pools(film, edition.learnUntil) }
            defaults[edition.learnUntil] = Defaults(film, grounds, edition.learnUntil, setups.values.flatten())
            for (family in SPOTS + CHOICES) {
                val pools = setups[family] ?: family.pools(film, edition.learnUntil)
                val temperaments = study.temperaments(pools, edition.learnUntil)
                val budgets = study.budgets(pools, temperaments, edition.learnUntil)
                pools.parMap { pool ->
                    fun roster(match: Int): List<String> = when {
                        match !in wanted -> emptyList()
                        // Whoever has just changed teams is on the list of both.
                        match == next -> upcoming.flatMap { rosters.of(it, next) }.distinct()
                        pool.key.map != null && film.matches[match].games.none { it.map == pool.key.map } -> emptyList()
                        else -> film.matches[match].teams.flatMap { rosters.of(it.id, match) }
                    }
                    val group = Study.groupOf(pool.key)
                    Walk(film, pool).forEach(temperaments.getValue(group), edition.window, Study.evidence(family.id), ::roster, budgets.getValue(group)) { p ->
                        if (p.line.match in wanted) {
                            issued.getOrPut(Triple(p.line.match, p.line.who, family)) { java.util.Collections.synchronizedList(ArrayList()) } += p
                        }
                    }
                }
            }
        }
    }

    fun fixture(match: Int): FixtureDto {
        val m = film.matches[match]
        return FixtureDto(dto(match), m.teams.map { brief(it.id, match, m.games.map { g -> g.map }) }, m.games.map(::game))
    }

    fun upcoming(team: String): BriefDto {
        val maps = film.clips.filter { it.round.attackers == team || it.round.defenders == team }.map { it.game.map }.distinct().sorted()
        return brief(team, next, maps)
    }

    private fun game(g: dejavu.model.Game): GameDto {
        val match = film.clips.first { it.game === g }.match
        val teams = film.matches[match].teams.map { it.id }
        val rounds = film.clips.filter { it.game === g }.map { c ->
            val attackers = teams.indexOf(c.round.attackers)
            val money = teams.map { t -> c.round.money(Side.entries.first { c.round.team(it) == t }).ordinal }
            RoundDto(c.round.number, attackers, if (c.round.attackersWon) attackers else 1 - attackers, c.attackedSite(), c.hit?.time, money)
        }
        return GameDto(g.map, listOf(0, 1).map { t -> rounds.count { it.winner == t } }, rounds)
    }

    private fun brief(team: String, match: Int, maps: List<String>): BriefDto {
        val roster = rosters.of(team, match)
        val reel = Reel(team)
        // Sorted, because they were issued by many threads and the same film has to give the same brief every time.
        fun previews(family: Family) = roster.flatMap { who -> issued[Triple(match, who, family)].orEmpty().sortedBy { it.pool.key.toString() } }
        val picks = Picks(previews(Families.AGENTS))
        fun side(map: String, side: Side): SideDto {
            fun here(family: Family) = previews(family).filter { it.pool.key.map == map && it.pool.key.side == side && picks.isWorthSaying(it) }
            val said = SPOTS.flatMap { f -> here(f).flatMap { spots(it, picks.chance(it), match, reel) } }.sortedByDescending { (_, spot) -> spot.p }
            val spots = said.map { it.second }
            return SideDto(
                spots = spots,
                choices = SITES.flatMap { f -> here(f).map { choice(it, reel, picks.chance(it)) } },
                defaults = if (spots.any { it.kind == Kind.OWN.id || it.kind == Kind.STANDARD.id }) null else defaults.getValue(editionOf.getValue(match).learnUntil).of(map, side),
                rehearsal = rehearsals?.deal(team, map, side, match, said.filter { (_, spot) -> spot.kind == Kind.OWN.id && spot.family != Families.PLANTS.id }),
            )
        }
        val briefs = maps.map { map ->
            MapBriefDto(
                map = map,
                played = film.matches.take(match).count { m -> m.games.any { it.map == map } && m.teams.any { it.id == team } },
                lineup = previews(Families.AGENTS).filter { it.pool.key.map == map }.map { choice(it, reel) },
                attack = side(map, Side.ATTACK),
                defense = side(map, Side.DEFENSE),
                prices = prices(map, match),
            )
        }
        val pistols = previews(Families.PISTOLS).map { choice(it, reel) }
        val operators = (previews(Families.OPERATOR_ATTACK) + previews(Families.OPERATOR_DEFENSE)).map { choice(it, reel) }
        // Comes last: everything above adds the matches it refers to.
        return BriefDto(team, roster.map { PersonDto(it, rosters.name(it)) }, reel.matches.map(dto), briefs, pistols, operators)
    }

    /** The earlier matches that a brief on [team] refers to, each stored once. */
    private class Reel(val team: String) {
        val matches = ArrayList<Int>()
        fun index(match: Int): Int = matches.indexOf(match).takeIf { it >= 0 } ?: matches.size.also { matches += match }
    }

    private fun spots(p: Preview, pick: Double?, match: Int, reel: Reel): List<Pair<Expected, SpotDto>> {
        val key = p.pool.key
        val said = p.pool.habits.indices.mapNotNull { h -> Kind.of(key.family, p.forecasts[h], p.filmRates[h])?.let { h to it } }
        val places = grounds[key.map!!].labels(said.map { (h, _) -> checkNotNull(p.pool.habits[h].at) })
        return said.zip(places) { (h, kind), place ->
            val f = p.forecasts[h]
            val at = checkNotNull(p.pool.habits[h].at)
            val used = if (key.family == Families.PLANTS.id) emptyList() else uses.of(key, p.line.who, at, match)
            Expected(p, h) to SpotDto(
                family = key.family, player = p.line.who, agent = key.agent, pick = pick?.let(::r3), what = key.ability!!, place = place,
                x = at.screenX, y = at.screenY, aim = used.aim(), second = used.second(),
                p = r3(f.probability), league = r3(f.league), certainty = r3(f.certainty), rounds = f.evidenceRounds, matches = f.evidenceMatches,
                film = r3(p.filmRates[h]), fades = p.temperament.halfLifeDays.toInt(), kind = kind.id, verdict = f.verdict.name,
                tape = tape(p, reel, timed = kind == Kind.OWN) { line, r -> if (line.shows(h, r)) '1' else '0' },
                actual = actual(p) { line, r -> if (line.shows(h, r)) '1' else '0' },
                tell = if (key.family != Families.SETUP_ATTACK.id) null else tells.getValue(editionOf.getValue(match).learnUntil).tells[key to h]
                    ?.let { t -> TellDto(t.sites.map(::r3), t.base.map(::r3), t.rounds, r3(t.information)) },
                shifts = if (p.budget === Budget.INDIFFERENT) null else Money.entries.map { r3(p.budget[it]) },
            )
        }
    }

    private fun choice(p: Preview, reel: Reel, pick: Double? = null): ChoiceDto {
        val order = p.pool.habits.indices.sortedByDescending { p.forecasts[it].probability }
            .let { o -> if (p.pool.key.family in SITES.map { it.id }) o.sorted() else o.filter { p.forecasts[it].probability >= 0.05 }.take(5).ifEmpty { o.take(1) } }
        fun mark(line: Line, r: Int): Char = order.indexOfFirst { line.shows(it, r) }.let { if (it < 0) '.' else '0' + it }
        val f = p.forecasts.first()
        return ChoiceDto(
            family = p.pool.key.family, player = p.line.who, agent = p.pool.key.agent, pick = pick?.let(::r3), side = p.pool.key.side?.name?.lowercase(),
            options = order.map { OptionDto(p.pool.habits[it].label, r3(p.forecasts[it].probability), r3(p.league[it]), r3(p.filmRates[it])) },
            certainty = r3(f.certainty), rounds = f.evidenceRounds, matches = f.evidenceMatches,
            tape = tape(p, reel, mark = ::mark), actual = actual(p, ::mark),
        )
    }

    private fun tape(p: Preview, reel: Reel, timed: Boolean = false, mark: (Line, Int) -> Char): List<TapeDto> = p.past.asReversed().map { line ->
        val other = rosters.team(line.who, line.match).takeIf { it != reel.team }
        if (p.pool.key.map == null) return@map TapeDto(reel.index(line.match), String(CharArray(line.rounds.size) { mark(line, it) }), team = other)
        val from = line.numbers.first()
        // In overtime sides alternate, so there are gaps to fill.
        fun strip(of: (Int) -> Char) = CharArray(line.numbers.last() - from + 1) { '-' }.also { marks -> line.numbers.forEachIndexed { i, n -> marks[n - from] = of(i) } }.concatToString()
        val clips = rounds.getValue(line.match).filter { it.game.map == p.pool.key.map }.associateBy { it.round.number }
        val attack = if (p.pool.key.ability == null) null else strip { clips.getValue(line.numbers[it]).attack() }
        fun each(of: (Clip) -> Int?) = if (timed) (from..line.numbers.last()).map { n -> if (n in line.numbers) of(clips.getValue(n)) else null } else null
        TapeDto(reel.index(line.match), strip { mark(line, it) }, from, attack, each { it.attackedAt() }, each { it.round.end.roundToInt() }, other)
    }

    /** Where the attack went, "x" when it never got onto a site, as a capital letter when it won the round. */
    private fun Clip.attack(): Char = (attackedSite()?.let { 'a' + it } ?: 'x').let { if (round.attackersWon) it.uppercaseChar() else it }

    /**
     * What happened in the match itself, one character for every round the team played on this side of the map, so that
     * all habits line up. "-" stands for rounds in which the question did not come up.
     */
    private fun actual(p: Preview, mark: (Line, Int) -> Char): String? {
        val line = p.line
        if (line.rounds.isEmpty()) return null
        val key = p.pool.key
        if (key.map == null || key.side == null) return String(CharArray(line.rounds.size) { mark(line, it) })
        val rounds = film.matches[line.match].games.first { it.map == key.map }.rounds
            .filter { r -> key.side.slots.any { r.players[it].id == line.who } }.map { it.number }
        return String(CharArray(rounds.size) { i -> line.numbers.indexOf(rounds[i]).let { if (it < 0) '-' else mark(line, it) } })
    }

    private fun prices(map: String, match: Int): List<PriceDto> {
        val book = answers.getValue(editionOf.getValue(match).learnUntil)
        return (book.sentinels + book.abilities).filter { it.tempo == Tempo.FAST }.map { a ->
            val e = a.on(map)
            PriceDto(a.subject, r3(e.gain), r3(e.low), r3(e.high), a.league.edge.rounds, r3(a.league.into.rate), r3(a.league.away.rate), a.proven)
        }
    }

    companion object {
        val SETUPS = listOf(Families.SETUP_DEFENSE, Families.SETUP_ATTACK)
        val SPOTS = SETUPS + Families.PLANTS
        val SITES = listOf(Families.SETUP_SITE, Families.GUARDS)
        val CHOICES = SITES + listOf(Families.AGENTS, Families.PISTOLS, Families.OPERATOR_ATTACK, Families.OPERATOR_DEFENSE)
    }
}

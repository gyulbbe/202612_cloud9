package dejavu.export

import dejavu.engine.Z95
import dejavu.habit.Clip
import dejavu.habit.Edition
import dejavu.habit.Families
import dejavu.habit.Film
import dejavu.habit.Study
import dejavu.habit.Walk
import dejavu.model.Side
import dejavu.rehearsal.Act
import dejavu.rehearsal.Check
import dejavu.rehearsal.Voice
import dejavu.rehearsal.isAlike
import dejavu.rehearse.Deck
import dejavu.rehearse.Decks
import dejavu.rehearse.Expected
import dejavu.store.parMap
import java.util.Collections
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.pow
import kotlin.math.sqrt

/** A way to practice for a match. */
sealed interface Practice {
    /** The rounds we deal, played by [partners] people who do each of their orders with a chance of [done]. */
    data class StandIns(val rounds: Int, val partners: Int, val done: Double) : Practice

    /** Against another team that plays as it always does. [similar] = one of the five with the most equal agents. */
    data class Scrim(val rounds: Int, val similar: Boolean) : Practice

    /** The best rounds of a similar team, dealt as we deal them and played without a mistake. */
    data class SimilarDealt(val rounds: Int) : Practice

    /** Everything that the team did in the matches we deal from. More than that nobody can show. */
    data object Film : Practice
}

/**
 * What a rehearsal is worth: how much of a match has somebody met before who practiced for it the day before?
 *
 * "Met" means that the same ability came from the same place. Whether they remember it, nobody can tell from film.
 */
class Coverage(private val film: Film, private val rosters: Rosters, private val decks: Decks = Decks(film)) {
    private val editions = Edition.rolling(film)
    private val clips = film.clips.groupBy { it.match }
    private val habits = habits()
    private val dealt: MutableSet<Part> = ConcurrentHashMap.newKeySet()

    /** One player in one round. */
    private data class Part(val clip: Clip, val side: Side, val agent: String)

    /** One side of one map of one graded match, and everything the team used on it in the half minute that is rehearsed. */
    private class Case(val match: Int, val deck: Deck, val habits: List<Expected>, val real: List<Act>)

    /** How many of [real] abilities each way to practice had shown before. */
    private class Tally(val match: Int, val real: Int, val met: Map<Practice, Double>)

    private val tallies: List<Tally> = editions.flatMap { it.window }.flatMap(::cases).parMap { case ->
        val others = others(case)
        if (others.size < SIMILAR) null else Tally(case.match, case.real.size, met(case, others))
    }.filterNotNull()

    val matches: Int get() = tallies.distinctBy { it.match }.size
    val sides: Int get() = tallies.size
    val uses: Int get() = tallies.sumOf { it.real }

    /** Share of everything the teams used. [within] is half the width of the 95% interval. */
    class Share(val met: Double, val within: Double)

    fun share(way: Practice): Share = ratio { it.met.getValue(way) }

    /** How much more of the match [way] shows than [other], measured side by side. */
    fun lead(way: Practice, other: Practice): Share = ratio { it.met.getValue(way) - it.met.getValue(other) }

    /** The smallest share of orders with which [partners] people show more than even the best rounds of a similar team would. */
    fun passMark(rounds: Int, partners: Int): Double? =
        share(Practice.SimilarDealt(rounds)).met.let { bar -> DONE.firstOrNull { share(Practice.StandIns(rounds, partners, it)).met > bar } }

    fun dto(): PracticeDto = PracticeDto(
        matches, sides, uses, r3(share(Practice.Film).met), listeners(), DONE,
        ROUNDS.map { rounds ->
            val (any, similar, best) = listOf(Practice.Scrim(rounds, similar = false), Practice.Scrim(rounds, similar = true), Practice.SimilarDealt(rounds))
            val usual = Practice.StandIns(rounds, PARTNERS.first(), USUAL)
            PracticeSizeDto(
                rounds, share(any).dto(), share(similar).dto(), share(best).dto(), lead(usual, similar).dto(), lead(usual, best).dto(),
                PARTNERS.map { n -> StandInsDto(n, DONE.map { r3(share(Practice.StandIns(rounds, n, it)).met) }, passMark(rounds, n)) },
            )
        },
    )

    /** What becomes of the rounds that we dealt when everybody does what they are told. */
    fun listeners(): ListenersDto {
        val check = Check()
        val voice = Voice()
        val rounds = film.clips.parMap { clip ->
            Side.entries.map { side -> side.slots.filter { Part(clip, side, clip.round.players[it].agent) in dealt }.map { checkNotNull(decks.take(clip, it)) to decks.seat(clip, side, clip.round.players[it].agent) } }
        }.flatten().filter { it.isNotEmpty() }
        val all = rounds.flatten()
        return ListenersDto(
            all.size,
            r3(all.sumOf { (player, seat) -> player.steps.indices.sumOf { seat.whereAt(it.toDouble()).metersTo(player.steps[it]) } / player.steps.size } / all.size),
            r3(all.sumOf { (_, seat) -> seat.moves.size }.toDouble() / all.size),
            r3(all.sumOf { (_, seat) -> seat.setUp.size + seat.uses.size }.toDouble() / all.sumOf { (player, _) -> player.acts.size }),
            all.sumOf { (_, seat) -> check.problems(seat).size },
            r3(rounds.count { five -> five.any { (_, seat) -> voice.settled(seat) > Voice.BUY_PHASE - Voice.LEAD } }.toDouble() / rounds.size),
        )
    }

    private fun Share.dto() = ShareDto(r3(met), r3(within))

    /** Rounds of one match are not independent of each other, so the matches are what we count. */
    private fun ratio(met: (Tally) -> Double): Share {
        val total = tallies.sumOf { it.real }.toDouble()
        val share = tallies.sumOf(met) / total
        val byMatch = tallies.groupBy { it.match }.values.map { them -> them.sumOf { met(it) - share * it.real } }
        return Share(share, Z95 * sqrt(byMatch.sumOf { it * it } * byMatch.size / (byMatch.size - 1)) / total)
    }

    private fun cases(match: Int): List<Case> = film.matches[match].games.flatMap { game ->
        film.matches[match].teams.flatMap { team ->
            Side.entries.mapNotNull { side ->
                val rounds = clips.getValue(match).filter { it.game === game && it.round.team(side) == team.id }
                val deck = if (rounds.size < ENOUGH_ROUNDS) null else decks.of(team.id, game.map, side, match)
                val real = rounds.flatMap { decks.acts(it, side) }
                if (deck == null || real.size < ENOUGH_USES) null else Case(match, deck, deck.players.flatMap { (who, agent) -> habits[Role(match, who, agent, game.map, side)].orEmpty() }, real)
            }
        }
    }

    private data class Role(val match: Int, val who: String, val agent: String, val map: String, val side: Side)

    /** The numbered utility habits of everybody before every graded match, as on the briefs. */
    private fun habits(): Map<Role, List<Expected>> {
        val all = ConcurrentHashMap<Role, MutableList<Expected>>()
        val study = Study(film, editions)
        editions.parMap { edition ->
            for (family in listOf(Families.SETUP_DEFENSE, Families.SETUP_ATTACK)) {
                val pools = family.pools(film, edition.learnUntil)
                val temperaments = study.temperaments(pools, edition.learnUntil)
                pools.parMap { pool ->
                    fun roster(match: Int) = if (film.matches[match].games.none { it.map == pool.key.map }) emptyList() else film.matches[match].teams.flatMap { rosters.of(it.id, match) }
                    Walk(film, pool).forEach(temperaments.getValue(Study.groupOf(pool.key)), edition.window, Study.evidence(family.id), ::roster) { p ->
                        for (h in pool.habits.indices) if (Kind.of(family.id, p.forecasts[h], p.filmRates[h]) == Kind.OWN) {
                            val role = Role(p.line.match, p.line.who, checkNotNull(pool.key.agent), checkNotNull(pool.key.map), checkNotNull(pool.key.side))
                            all.getOrPut(role) { Collections.synchronizedList(ArrayList()) } += Expected(p, h)
                        }
                    }
                }
            }
        }
        // They were found by many threads, and the same film has to give the same rounds every time.
        return all.mapValues { (_, them) -> them.sortedBy { "${it.preview.pool.key} ${it.habit}" } }
    }

    private fun met(case: Case, others: List<Deck>): Map<Practice, Double> = buildMap {
        val shown = others.map { other -> other to case.real.map { r -> other.acts.count { round -> round.any { it.isAlike(r) } } } }
        for (rounds in ROUNDS) {
            val asked = asked(case, rounds)
            for (partners in PARTNERS) {
                val chances = asked.take(partners).flatten().let { orders -> case.real.map { r -> orders.count { it.isAlike(r) } } }
                for (done in DONE) put(Practice.StandIns(rounds, partners, done), chances.sumOf { 1 - (1 - done).pow(it) })
            }
            val scrims = shown.map { (other, with) -> with.sumOf { chance(it, other.film.size, rounds) } }
            put(Practice.Scrim(rounds, similar = false), scrims.average())
            put(Practice.Scrim(rounds, similar = true), scrims.take(SIMILAR).average())
            put(Practice.SimilarDealt(rounds), others.take(SIMILAR).map { deck -> count(case.real, deck.deal(emptyList(), rounds).cards.flatMap { deck.acts[it] }) }.average())
        }
        put(Practice.Film, count(case.real, case.deck.acts.flatten()))
    }

    /** What the stand-ins are asked to use over all rounds of a rehearsal, seat by seat, the busiest one first. */
    private fun asked(case: Case, size: Int): List<List<Act>> {
        val hand = case.deck.deal(case.habits, size).cards
        // Everybody keeps their agent for the whole rehearsal.
        return case.deck.agents.map { agent ->
            hand.flatMap {
                dealt += Part(case.deck.film[it], case.deck.side, agent)
                decks.seat(case.deck.film[it], case.deck.side, agent).let { seat -> seat.setUp + seat.uses }
            }.map { Act(it.at, it.ability, it.place.spot) }
        }.sortedByDescending { it.size }
    }

    /** How much of [real] was met by somebody who saw all of [practice]. */
    private fun count(real: List<Act>, practice: List<Act>): Double = real.count { r -> practice.any { it.isAlike(r) } }.toDouble()

    /** The chance that [dealt] rounds, picked by nobody out of [all], include one of the [with] rounds that have it. */
    private fun chance(with: Int, all: Int, dealt: Int): Double = 1 - (0 until dealt).fold(1.0) { none, i -> none * maxOf(0, all - with - i) / (all - i) }

    /** Teams to practice against instead, the most similar ones first. */
    private fun others(case: Case): List<Deck> = decks.teams(case.deck.map, case.deck.side).filter { it != case.deck.team }
        .mapNotNull { decks.of(it, case.deck.map, case.deck.side, case.match) }
        .sortedWith(compareBy({ -it.agents.count { a -> a in case.deck.agents } }, { -it.film.last().match }, { it.team }))

    companion object {
        /** One rehearsal, and two of them. */
        val ROUNDS = listOf(6, 12)
        val PARTNERS = listOf(5, 4, 3, 2)
        val DONE = (6..20).map { it / 20.0 }

        /** Most people miss an order now and then. */
        const val USUAL = 0.7

        /** How many similar teams a scrim is averaged over. */
        const val SIMILAR = 5

        private const val ENOUGH_ROUNDS = 6
        private const val ENOUGH_USES = 10
    }
}

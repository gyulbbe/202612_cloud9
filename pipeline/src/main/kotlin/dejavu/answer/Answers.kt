package dejavu.answer

import dejavu.engine.Edge
import dejavu.engine.spreadBetween
import dejavu.engine.survivors
import dejavu.habit.Clip
import dejavu.habit.Film
import dejavu.habit.SETUP_ENDS
import dejavu.habit.setupSite
import dejavu.maps.Kit
import dejavu.model.Cast
import dejavu.model.Round
import dejavu.model.Side
import kotlin.math.sqrt

/**
 * One attack on a site and the fact we want to price.
 * @property exposure how much it ran into the thing: 1 = right into it, 0 = went elsewhere, or our forecast in between
 */
class Attack(val stratum: String, val game: String, val exposure: Double, val won: Boolean) {
    constructor(stratum: String, game: String, into: Boolean, won: Boolean) : this(stratum, game, if (into) 1.0 else 0.0, won)
}

/** Raw counts behind an [Edge], so a coach can see the sample and not just the conclusion. */
class Record(val rounds: Int, val won: Int) {
    val rate: Double get() = if (rounds == 0) 0.0 else won.toDouble() / rounds
}

class Price(val edge: Edge, val into: Record, val away: Record)

/** How the attack of this round ended, and whether it went to [site]. Only for rounds with a hit. */
internal fun Clip.attack(site: Int): Attack = checkNotNull(hit).let { Attack("${game.map}/${it.site}", game.id, it.site == site, round.attackersWon) }

/**
 * What running into something costs the attackers, in win probability.
 *
 * Compares only like with like: attacks on the same site of the same map ([Attack.stratum]). Rounds of one map are not
 * independent of each other, so the error is clustered by game.
 */
fun price(attacks: List<Attack>): Price? {
    val strata = attacks.groupBy { it.stratum }.values.filter { s -> s.any { it.exposure != s[0].exposure } }
    val used = strata.flatten()
    if (used.size < MIN_ROUNDS) return null
    var xx = 0.0
    var xy = 0.0
    val centered = ArrayList<Triple<String, Double, Double>>(used.size)
    for (s in strata) {
        val mx = s.sumOf { it.exposure } / s.size
        val my = s.count { it.won }.toDouble() / s.size
        for (a in s) {
            val x = a.exposure - mx
            val y = (if (a.won) 1.0 else 0.0) - my
            xx += x * x
            xy += x * y
            centered += Triple(a.game, x, y)
        }
    }
    if (xx <= 0) return null
    val gain = xy / xx
    val scores = HashMap<String, Double>()
    for ((game, x, y) in centered) scores.merge(game, x * (y - gain * x), Double::plus)
    val error = sqrt(scores.values.sumOf { it * it }) / xx
    fun record(into: Boolean) = used.filter { (it.exposure >= 0.5) == into }.let { r -> Record(r.size, r.count { it.won }) }
    val into = record(true)
    val away = record(false)
    // A handful of rounds on either side makes the clustered error look far smaller than it is.
    if (minOf(into.rounds, away.rounds) < MIN_SIDE) return null
    return Price(Edge(gain, error, used.size), into, away)
}

const val MIN_ROUNDS = 150
const val MIN_SIDE = 50

/** Before this second an attack meets the setup as it was built; later the defenders have usually moved. */
const val FAST_UNTIL = 35

enum class Tempo(val label: String) {
    FAST("before 0:35"),
    LATER("after 0:35"),
    ;

    companion object {
        fun of(second: Int): Tempo = if (second < FAST_UNTIL) FAST else LATER
    }
}

/** What happened to the attacks of one [tempo] that ran into one [subject]'s setup. */
class Answer(
    val subject: String,
    val tempo: Tempo,
    val league: Price,
    val byMap: Map<String, Price>,
    /** The same question asked separately of the first and the second half of the calendar. */
    val halves: List<Price?>,
) {
    /** Set by the [AnswerBook] once all questions are on the table. */
    var proven: Boolean = false
        internal set

    /** How much the price really differs from map to map. */
    val betweenMaps: Double = spreadBetween(byMap.values.map { it.edge })

    /** The price on one map: the map's own rounds, steadied by the league-wide estimate. */
    fun on(map: String): Edge = byMap[map]?.edge?.shrunkTo(league.edge, betweenMaps) ?: league.edge

    /** Both halves of the calendar point the same way as the whole. */
    val repeats: Boolean get() = halves.all { it != null && it.edge.gain * league.edge.gain > 0 && it.edge.luck < 0.1 }
}

/**
 * Answers the question every scouting report leaves open: and what do we do about it?
 *
 * Only looks at utility that is placed before the attack shows itself. Utility used in reaction to an attack would make
 * cause and effect trade places.
 */
class AnswerBook(film: Film, learnUntil: Int = film.matches.size) {
    private val hits = film.clips.filter { it.match < learnUntil && it.hit != null }
    private val attacks = hits.filter { it.round.fullBuy }
    private val half = learnUntil / 2

    /** By sentinel: attacking the site their utility guards, versus attacking another one. */
    val sentinels: List<Answer> = Kit.SENTINELS.keys.flatMap { agent -> answers(agent) { guardedBy(agent, it) } }

    /** By ability: the same question for every piece of utility that defenders put down early. */
    val abilities: List<Answer> = attacks.asSequence()
        .flatMap { c -> c.round.casts.filter { it.isSetup() }.map { it.ability }.distinct() }
        .groupingBy { it }.eachCount().filterValues { it >= 400 }.keys.sorted()
        .flatMap { ability ->
            answers(ability) { clip ->
                val sites = clip.round.casts.filter { it.isSetup() && it.ability == ability }
                    .takeLast(Kit.ability(ability).carries.coerceAtLeast(1)).map { clip.sheet.nearestSite(it.at) }
                sites.firstOrNull()?.takeIf { s -> sites.all { it == s } }
            }
        }

    init {
        // We asked all of these at once, so we judge them all at once.
        val all = sentinels + abilities
        survivors(all.map { it.league.edge }).forEachIndexed { i, survives -> all[i].proven = survives && all[i].repeats }
    }

    val asked: Int get() = sentinels.size + abilities.size

    /**
     * What running into [agent]'s setup costs, had we drawn our lines elsewhere: at another [second], or at another idea
     * of what a full [buy] is. A finding that hangs on where we drew them would be none.
     */
    fun redrawn(agent: String, second: Int = FAST_UNTIL, buy: Int = Round.FULL_BUY): Price? =
        price(hits.filter { c -> c.hit!!.time < second && Side.entries.all { c.round.loadout(it) >= buy } }.mapNotNull { c -> guardedBy(agent, c)?.let(c::attack) })

    private fun guardedBy(agent: String, clip: Clip): Int? =
        Side.DEFENSE.slots.firstOrNull { clip.round.players[it].agent == agent }?.let { setupSite(clip, it) }?.takeIf { it >= 0 }

    private fun Cast.isSetup() = slot in Side.DEFENSE.slots && time < SETUP_ENDS && Kit.isPlacedAhead(ability)

    private fun answers(subject: String, siteOf: (Clip) -> Int?): List<Answer> {
        val rounds = attacks.mapNotNull { c -> siteOf(c)?.let { c to it } }
        return Tempo.entries.mapNotNull { tempo ->
            val some = rounds.filter { (c, _) -> Tempo.of(c.hit!!.time) == tempo }
            fun price(part: List<Pair<Clip, Int>>) = price(part.map { (c, site) -> c.attack(site) })
            val (early, late) = some.partition { it.first.match < half }
            Answer(
                subject, tempo,
                league = price(some) ?: return@mapNotNull null,
                byMap = some.groupBy { it.first.game.map }.mapNotNull { (map, part) -> price(part)?.let { map to it } }.toMap(),
                halves = listOf(price(early), price(late)),
            )
        }
    }
}

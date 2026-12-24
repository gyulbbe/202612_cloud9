package dejavu.answer

import dejavu.engine.survivors
import dejavu.habit.Clip
import dejavu.habit.Edition
import dejavu.habit.Families
import dejavu.habit.Film
import dejavu.habit.PoolKey
import dejavu.habit.Study
import dejavu.model.Side
import dejavu.store.parMap
import java.util.concurrent.ConcurrentHashMap

/**
 * Two more things a coach might act on: go where they stand thin, and go where their setup has been beaten before.
 *
 * Priced like the answers, on early attacks in full buys, but in the graded matches only, because the advice comes from
 * earlier ones. Judged together with the [book]: a hunch that would not stand among all our questions is not for a brief.
 */
class Hunches(private val film: Film, study: Study, book: AnswerBook, private val editions: List<Edition> = Edition.rolling(film)) {
    private val early = film.clips.withIndex().filter { (_, c) -> c.round.fullBuy && c.hit?.let { Tempo.of(it.time) } == Tempo.FAST }

    val all: List<Answer> = listOfNotNull(answer(THIN, thinnest(study)), answer(BEATEN, editions.parMap(::weakest).flatten()))

    init {
        val asked = all + book.sentinels + book.abilities
        survivors(asked.map { it.league.edge }).zip(all) { survives, hunch -> hunch.proven = survives && hunch.repeats }
    }

    /** A round and the site we would have pointed to. */
    private class Tip(val clip: Clip, val site: Int)

    private fun answer(subject: String, tips: List<Tip>): Answer? {
        fun price(some: List<Tip>) = price(some.map { it.clip.attack(it.site) })
        val half = (editions.first().window.first + editions.last().window.last) / 2
        val (first, second) = tips.partition { it.clip.match < half }
        return price(tips)?.let { Answer(subject, Tempo.FAST, it, emptyMap(), listOf(price(first), price(second))) }
    }

    /** The site that this team was expected to guard less than other teams do. */
    private fun thinnest(study: Study): List<Tip> {
        val lean = ConcurrentHashMap<Triple<Int, PoolKey, String>, DoubleArray>()
        study.grade(Families.GUARDS) { p -> lean[Triple(p.line.match, p.pool.key, p.line.who)] = DoubleArray(p.forecasts.size) { p.forecasts[it].probability - p.league[it] } }
        return early.mapNotNull { (_, c) ->
            // Whoever we have no film of is taken to stand where everybody stands.
            val leans = Side.DEFENSE.slots.map { c.round.players[it] }.mapNotNull { lean[Triple(c.match, PoolKey(Families.GUARDS.id, c.game.map, Side.DEFENSE, it.agent, null), it.id)] }
            if (leans.isEmpty()) null else Tip(c, c.sheet.sites.indices.minBy { site -> leans.sumOf { it[site] } })
        }
    }

    private class Tally {
        var rounds = 0
        var won = 0

        fun add(attackersWon: Boolean) {
            rounds++
            if (attackersWon) won++
        }

        /** Steadied towards what is [usual], or else three lucky rounds would pass for a weakness. */
        fun rate(usual: Double): Double = (won + STEADINESS * usual) / (rounds + STEADINESS)
    }

    /** The site that was won more often than usual in earlier matches while the same utility was up. */
    private fun weakest(edition: Edition): List<Tip> {
        val trace = Families.SETUP_DEFENSE.trace(film, edition.learnUntil)
        val usual = HashMap<Pair<String, Int>, Tally>()
        val against = HashMap<Pair<Pair<PoolKey, Int>, Int>, Tally>()
        for ((i, c) in early.takeWhile { (_, c) -> c.match < edition.learnUntil }) {
            val site = c.hit!!.site
            usual.getOrPut(c.game.map to site) { Tally() }.add(c.round.attackersWon)
            for (spot in trace.seen(i, c)) against.getOrPut(spot to site) { Tally() }.add(c.round.attackersWon)
        }
        return early.filter { (_, c) -> c.match in edition.window }.mapNotNull { (i, c) ->
            val spots = trace.seen(i, c)
            fun gain(site: Int): Double {
                val rate = usual[c.game.map to site]?.rate(0.5) ?: 0.5
                return spots.sumOf { (against[it to site]?.rate(rate) ?: rate) - rate }
            }
            if (spots.isEmpty()) null else Tip(c, c.sheet.sites.indices.maxBy(::gain))
        }
    }

    companion object {
        const val THIN = "thin-site"
        const val BEATEN = "beaten-site"
        private const val STEADINESS = 50.0
    }
}

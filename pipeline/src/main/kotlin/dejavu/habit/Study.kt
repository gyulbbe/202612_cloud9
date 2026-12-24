package dejavu.habit

import dejavu.engine.Calibration
import dejavu.engine.Scorecard
import dejavu.engine.Temperament
import dejavu.engine.logLikelihood
import dejavu.store.parMap

/** How well one family of tendencies carries over to the next match. */
class FamilyResult(val family: Family) {
    /** Forecast from earlier matches only. */
    val before = Scorecard()

    /** The same rounds, forecast from earlier matches (first) and from earlier matches plus the rounds already played (second). */
    val liveBaseline = Scorecard()
    val live = Scorecard()

    /** What an ordinary report would have promised: the percentage seen on film. */
    val film = Scorecard()
    val calibration = Calibration()
    val filmCalibration = Calibration()

    /** The latest temperaments learned, for the record. */
    var temperaments: Map<String, Temperament> = emptyMap()
        internal set
}

/** A stretch of the calendar that is graded with everything learned before it began. */
class Edition(val window: IntRange) {
    val learnUntil: Int get() = window.first

    companion object {
        /** Splits the later part of the calendar into [count] stretches, so the model is re-learned as the season goes on. */
        fun rolling(film: Film, from: Double = 0.4, count: Int = 6): List<Edition> {
            val start = film.cut(from)
            val step = (film.matches.size - start + count - 1) / count
            return (start until film.matches.size step step).map { Edition(it until minOf(it + step, film.matches.size)) }
        }
    }
}

/**
 * Asks of every kind of tendency: does knowing the player beat assuming they are like everybody else?
 *
 * Everything that is learned (spots, temperaments) comes from matches before the [Edition] it is used in.
 */
class Study(private val film: Film, private val editions: List<Edition> = Edition.rolling(film)) {
    fun run(families: List<Family>): List<FamilyResult> = families.parMap { grade(it) }

    /** Grades a family; [visit] sees every single forecast, for those who want more than the totals. */
    fun grade(family: Family, visit: (Preview) -> Unit = {}): FamilyResult {
        val r = FamilyResult(family)
        for (edition in editions) {
            val pools = family.pools(film, edition.learnUntil)
            val temperaments = temperaments(pools, edition.learnUntil)
            r.temperaments = temperaments
            for (pool in pools) {
                Walk(film, pool).forEach(temperaments.getValue(groupOf(pool.key)), edition.window, evidence(family.id)) { p ->
                    score(p, r)
                    visit(p)
                }
            }
        }
        return r
    }

    private fun score(p: Preview, r: FamilyResult) {
        val rounds = p.line.rounds.size
        for (h in p.pool.habits.indices) {
            val f = p.forecasts[h]
            val seen = p.line.seen[h]
            r.before.add(f.probability, p.league[h], seen, rounds)
            r.film.add(p.filmRates[h], p.league[h], seen, rounds)
            r.calibration.add(f.probability, seen, rounds)
            r.filmCalibration.add(p.filmRates[h], seen, rounds)
            var sofar = 0
            for (i in 0 until rounds) {
                val now = if (p.line.shows(h, i)) 1 else 0
                if (i > 0) {
                    r.live.add(f.afterSeeing(sofar, i).probability, p.league[h], now, 1)
                    r.liveBaseline.add(f.probability, p.league[h], now, 1)
                }
                sofar += now
            }
        }
    }

    /** Learns how each kind of habit behaves from the matches before [until]. */
    fun temperaments(pools: List<Pool>, until: Int): Map<String, Temperament> {
        val tuning = until / 4 until until
        val family = tune(pools, START, tuning)
        return pools.groupBy { groupOf(it.key) }.toList().parMap { (group, members) ->
            // A rare ability gets the temperament of its family instead of one fitted to a handful of matches.
            val enough = members.sumOf { p -> p.lines.count { it.match in tuning } } >= 150
            group to if (enough) tune(members, family, tuning) else family
        }.toMap()
    }

    /** Climbs, one setting at a time, to the temperament under which the tuning matches were least surprising. */
    private fun tune(pools: List<Pool>, start: Temperament, tuning: IntRange): Temperament {
        val tried = HashMap<Temperament, Double>()
        fun score(t: Temperament) = tried.getOrPut(t) { pools.parMap { likelihood(it, t, tuning) }.sum() }
        var best = start
        while (true) {
            val better = neighbors(best).maxBy(::score)
            if (score(better) <= score(best)) return best
            best = better
        }
    }

    private fun neighbors(t: Temperament): List<Temperament> =
        STRENGTHS.around(t.strength).map { t.copy(strength = it) } +
            SPREADS.around(t.spread).map { t.copy(spread = it) } +
            HALF_LIVES.around(t.halfLifeDays).map { t.copy(halfLifeDays = it) }

    private fun List<Double>.around(v: Double): List<Double> = indexOf(v).let { i -> listOfNotNull(getOrNull(i - 1), getOrNull(i + 1)) }

    private fun likelihood(pool: Pool, t: Temperament, tuning: IntRange): Double {
        var sum = 0.0
        Walk(film, pool).forEach(t, tuning, evidence(pool.key.family)) { p ->
            for (h in pool.habits.indices) {
                val f = p.forecasts[h]
                sum += logLikelihood(p.line.seen[h], p.line.rounds.size, f.certainty * f.probability, f.certainty * (1 - f.probability))
            }
        }
        return sum
    }

    companion object {
        private val START = Temperament(16.0, 32.0, 60.0)
        private val STRENGTHS = listOf(1.0, 2.0, 4.0, 8.0, 16.0, 32.0, 64.0, 128.0, 256.0)
        private val SPREADS = listOf(0.5, 1.0, 2.0, 4.0, 8.0, 16.0, 32.0, 64.0, 128.0)
        private val HALF_LIVES = listOf(7.0, 14.0, 30.0, 60.0, 120.0, 240.0, 480.0, 960.0)

        /** Setup utility differs by ability; every other family behaves as one. */
        fun groupOf(key: PoolKey): String = listOfNotNull(key.family, key.ability.takeIf { key.agent != null }).joinToString("/")

        /** Rounds of film we want on a player before we say anything about them. */
        fun evidence(family: String): Int = when (family) {
            "agent" -> 2
            "pistol-weapon", "plant-spot" -> 4
            else -> 8
        }
    }
}

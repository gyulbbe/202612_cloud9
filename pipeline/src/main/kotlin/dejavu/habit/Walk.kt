package dejavu.habit

import dejavu.engine.Forecast
import dejavu.engine.HabitModel
import dejavu.engine.Temperament

/** What we knew about one player just before one match, and what then happened. */
class Preview(val pool: Pool, val line: Line, val league: DoubleArray, val forecasts: Array<Forecast>, val filmRates: DoubleArray)

/**
 * Replays the calendar. For every match it hands out forecasts made from strictly earlier matches, and only then lets
 * that match become evidence. There is no other way to get a forecast in this code base, so nothing can peek ahead.
 */
class Walk(private val film: Film, private val pool: Pool) {
    private val n = pool.habits.size
    private val leagueSeen = IntArray(n)
    private var leagueRounds = 0
    private val pasts = HashMap<String, ArrayList<Line>>()

    /** Visits the matches in [window] for which there is enough film on both the league and the player. */
    fun forEach(temperament: Temperament, window: IntRange, evidence: Int, visit: (Preview) -> Unit) {
        check(leagueRounds == 0) { "a walk can only be taken once" }
        var i = 0
        while (i < pool.lines.size) {
            val match = pool.lines[i].match
            if (match > window.last) break
            var j = i
            while (j < pool.lines.size && pool.lines[j].match == match) j++
            if (match in window && leagueRounds >= LEAGUE_ROUNDS) {
                val league = league()
                for (l in i until j) preview(pool.lines[l], league, temperament, evidence)?.let(visit)
            }
            for (l in i until j) learn(pool.lines[l])
            i = j
        }
    }

    /** Forecasts for a match that has not been played yet, one day after the last match we know. */
    fun next(temperament: Temperament, evidence: Int): Map<String, Preview> {
        check(leagueRounds == 0) { "a walk can only be taken once" }
        pool.lines.forEach(::learn)
        if (leagueRounds < LEAGUE_ROUNDS) return emptyMap()
        val league = league()
        val upcoming = film.matches.size
        return pasts.keys.mapNotNull { who ->
            preview(Line(who, upcoming, LongArray(0), n), league, temperament, evidence)?.let { who to it }
        }.toMap()
    }

    private fun league(): DoubleArray = DoubleArray(n) { (leagueSeen[it] + 0.5 / (n + 1)) / (leagueRounds + 0.5) }

    private fun preview(line: Line, league: DoubleArray, t: Temperament, evidence: Int): Preview? {
        val past = pasts[line.who] ?: return null
        if (past.sumOf { it.rounds.size } < evidence) return null
        return Preview(pool, line, league, forecasts(past, line.match, league, t), filmRates(past))
    }

    private fun forecasts(past: List<Line>, match: Int, league: DoubleArray, t: Temperament): Array<Forecast> {
        val rate = DoubleArray(n)
        var weight = 0.0
        var rounds = 0
        for (m in past) {
            val worth = HabitModel.worth(m.rounds.size, film.daysBetween(m.match, match), t)
            weight += worth
            rounds += m.rounds.size
            for (h in 0 until n) if (m.seen[h] > 0) rate[h] += worth * m.seen[h] / m.rounds.size
        }
        return Array(n) { HabitModel.conclude(league[it], rate[it], weight, rounds, past.size, t) }
    }

    /** The percentages an ordinary scouting report would print: how often it happened on film. */
    private fun filmRates(past: List<Line>): DoubleArray {
        val rounds = past.sumOf { it.rounds.size }.toDouble()
        return DoubleArray(n) { h -> past.sumOf { it.seen[h] } / rounds }
    }

    private fun learn(line: Line) {
        for (h in 0 until n) leagueSeen[h] += line.seen[h]
        leagueRounds += line.rounds.size
        pasts.getOrPut(line.who) { ArrayList() } += line
    }

    companion object {
        /** Below this many league rounds there is no meaningful "everyone does it". */
        const val LEAGUE_ROUNDS = 80
    }
}

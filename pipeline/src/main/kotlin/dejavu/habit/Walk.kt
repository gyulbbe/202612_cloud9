package dejavu.habit

import dejavu.engine.Budget
import dejavu.engine.Forecast
import dejavu.engine.HabitModel
import dejavu.engine.Temperament

/** What we knew about one player just before one match, and what then happened. */
class Preview(
    val pool: Pool,
    /** The match itself. Has no rounds when the player did something else that day, or when it is still to be played. */
    val line: Line,
    /** The player's earlier matches, oldest first. */
    val past: List<Line>,
    val league: DoubleArray,
    val forecasts: Array<Forecast>,
    /** The percentages an ordinary scouting report would print: how often it happened on film. */
    val filmRates: DoubleArray,
    /** What money does to these habits. */
    val budget: Budget,
    /** How habits of this kind behave. */
    val temperament: Temperament,
)

/**
 * Replays the calendar. For every match it hands out forecasts made from strictly earlier matches, and only then lets
 * that match become evidence. There is no other way to get a forecast in this code base, so nothing can peek ahead.
 */
class Walk(private val film: Film, private val pool: Pool) {
    private val n = pool.habits.size
    private val leagueSeen = IntArray(n)
    private var leagueRounds = 0
    private val pasts = HashMap<String, ArrayList<Line>>()

    /**
     * Visits the matches in [window] for which there is enough film on both the league and the player.
     *
     * The window may run one past the last match: that is the match still to be played.
     * @param roster players to ask about even if they turn out to do something else in that match
     * @param budget handed on to every preview; the forecasts themselves are averages over all kinds of rounds
     */
    fun forEach(
        temperament: Temperament,
        window: IntRange,
        evidence: Int,
        roster: (Int) -> Collection<String> = { emptyList() },
        budget: Budget = Budget.INDIFFERENT,
        visit: (Preview) -> Unit,
    ) {
        check(leagueRounds == 0) { "a walk can only be taken once" }
        var next = 0
        for (match in 0..window.last) {
            val from = next
            while (next < pool.lines.size && pool.lines[next].match == match) next++
            if (match in window && leagueRounds >= LEAGUE_ROUNDS) {
                val league = league()
                for (l in from until next) preview(pool.lines[l], league, temperament, evidence, budget)?.let(visit)
                for (who in roster(match)) {
                    if ((from until next).any { pool.lines[it].who == who }) continue
                    preview(Line(who, match, LongArray(0), IntArray(0), n), league, temperament, evidence, budget)?.let(visit)
                }
            }
            for (l in from until next) learn(pool.lines[l])
        }
    }

    private fun league(): DoubleArray = DoubleArray(n) { (leagueSeen[it] + 0.5 / (n + 1)) / (leagueRounds + 0.5) }

    private fun preview(line: Line, league: DoubleArray, t: Temperament, evidence: Int, budget: Budget): Preview? {
        val past = pasts[line.who] ?: return null
        if (past.sumOf { it.rounds.size } < evidence) return null
        return Preview(pool, line, past.toList(), league, forecasts(past, line.match, league, t), filmRates(past), budget, t)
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

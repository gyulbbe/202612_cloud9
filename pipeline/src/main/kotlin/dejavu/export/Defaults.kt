package dejavu.export

import dejavu.habit.Film
import dejavu.habit.Pool
import dejavu.maps.screenX
import dejavu.maps.screenY
import dejavu.model.Side
import dejavu.rehearse.Grounds

/** What everybody does, seen from match [until]: the honest answer when we know nothing about a team. */
class Defaults(private val film: Film, private val grounds: Grounds, private val until: Int, pools: List<Pool>) {
    private val recent = (0 until until).filter { film.daysBetween(it, until - 1) <= WINDOW }.toSet()

    /** By map: line-ups seen, and how many of them had each agent. */
    private val picks: Map<String, Pair<Int, Map<String, Int>>> = film.clips.filter { it.match in recent }.distinctBy { it.game }
        .groupBy { it.game.map }
        .mapValues { (_, clips) ->
            clips.size * 2 to clips.flatMap { c -> Side.entries.flatMap { s -> s.slots.map { c.round.players[it].agent }.distinct() } }.groupingBy { it }.eachCount()
        }

    private val byPlace: Map<Pair<String, Side>, List<DefaultDto>> = pools.flatMap { pool ->
        val (lineups, agents) = picks[pool.key.map] ?: return@flatMap emptyList()
        val picked = agents.getOrDefault(pool.key.agent!!, 0).toDouble() / lineups
        val lines = pool.lines.filter { it.match in recent }
        val rounds = lines.sumOf { it.rounds.size }
        if (picked < PICKED || rounds < ROUNDS) return@flatMap emptyList()
        pool.habits.mapIndexedNotNull { h, habit ->
            val rate = lines.sumOf { it.seen[h] }.toDouble() / rounds
            if (rate < RATE) return@mapIndexedNotNull null
            val at = checkNotNull(habit.at)
            (pool.key.map!! to pool.key.side!!) to
                DefaultDto(pool.key.agent, r3(picked), pool.key.ability!!, grounds[pool.key.map].label(at), at.screenX, at.screenY, r3(rate), rounds)
        }
    }.groupBy({ it.first }, { it.second })

    fun of(map: String, side: Side): List<DefaultDto> = byPlace[map to side].orEmpty().sortedByDescending { it.picked * it.rate }.take(ROWS)

    companion object {
        /** Days. Older line-ups belong to an older meta. */
        const val WINDOW = 180
        const val PICKED = 0.2
        const val RATE = 0.25
        const val ROUNDS = 150
        const val ROWS = 8
    }
}

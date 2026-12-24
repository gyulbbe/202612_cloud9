package dejavu.habit

import dejavu.engine.Money
import dejavu.maps.Atlas
import dejavu.maps.MapSheet
import dejavu.model.Game
import dejavu.model.Round
import dejavu.model.Series
import dejavu.model.Side

/** One round together with the match it belongs to. */
class Clip(val series: Series, val match: Int, val game: Game, val round: Round) {
    val sheet: MapSheet = Atlas[game.map]
    val hit: Hit? by lazy(LazyThreadSafetyMode.PUBLICATION) { findHit() }

    fun slots(side: Side): IntRange = side.slots

    private fun findHit(): Hit? {
        val until = minOf(round.end, round.plant?.time ?: Float.MAX_VALUE, 140f).toInt()
        for (t in 0..until) {
            for (s in sheet.sites.indices) {
                val center = sheet.sites[s].at
                val near = Side.ATTACK.slots.count { slot ->
                    round.track.isAlive(t, slot) && (round.track.at(t, slot)?.let { it.distanceTo(center) < HIT_RADIUS } ?: false)
                }
                if (near >= HIT_PLAYERS) return Hit(s, t)
            }
        }
        return null
    }

    companion object {
        /** We call it a hit when three living attackers are within 20 m of the middle of a site. */
        const val HIT_PLAYERS = 3
        const val HIT_RADIUS = 2_000f
    }
}

class Hit(val site: Int, val time: Int)

/** Every round we know, in the order the matches were played. */
class Film(series: List<Series>) {
    val matches: List<Series> = series.sortedBy { it.startedAt }
    val clips: List<Clip> = matches.flatMapIndexed { i, s -> s.games.flatMap { g -> g.rounds.map { Clip(s, i, g, it) } } }

    /** Days between two matches. Used to let old evidence fade. The index after the last match means "tomorrow". */
    fun daysBetween(earlier: Int, later: Int): Double {
        val now = if (later < matches.size) matches[later].startedAt else matches.last().startedAt + DAY.toLong()
        return ((now - matches[earlier].startedAt) / DAY).coerceAtLeast(0.0)
    }

    /** What the side that [key] is about could afford in each round of [line]. */
    fun money(key: PoolKey, line: Line): List<Money> {
        val rounds = matches[line.match].games.first { it.map == key.map }.rounds.associateBy { it.number }
        return line.numbers.map { rounds.getValue(it).money(checkNotNull(key.side)) }
    }

    /** The first match that started at least [share] of the way through the calendar of matches. */
    fun cut(share: Double): Int = (matches.size * share).toInt()

    companion object {
        private const val DAY = 86_400_000.0
    }
}


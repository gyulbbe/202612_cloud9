package dejavu.habit

import dejavu.World
import dejavu.model.Side
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * Junie, an agent that never saw this code, wrote the forecast once more from docs/METHODOLOGY.md alone. Two programs
 * that share nothing but a page of text have to say the same, or the page does not say what the code does.
 */
class RebuildTest {
    private class Row(val match: Int, val day: Int, val ability: String, val agent: String, val map: String, val player: String, val rounds: Int, val seen: List<Int>) {
        override fun toString() = "$match,$day,$ability,$agent,$map,$player,$rounds,${seen.joinToString(" ")}"
    }

    private class Kit(val ability: String, val agent: String, val spots: Int, val steady: Int)

    private val league = madeUp()

    @Test
    fun theLeagueIsMadeUp() {
        assertEquals(listOf("match,day,ability,agent,map,player,rounds,seen") + league.map { it.toString() }, file("film.csv"))
    }

    @Test
    fun twoProgramsMakeTheSameForecasts() {
        val theirs = file("forecasts.csv").drop(1).associate { line -> line.split(',').let { it.take(5) to it.drop(5).map(String::toDouble) } }
        val ours = forecasts()
        assertEquals(ours.keys, theirs.keys)
        for ((what, numbers) in ours) {
            numbers.zip(theirs.getValue(what)).forEach { (a, b) -> assertTrue(abs(a - b) < 1e-12, "$what: we say $numbers, they say ${theirs[what]}") }
        }
    }

    /** By match, ability, map, player and spot: the chance, how sure we are of it, and the range for twelve rounds. */
    private fun forecasts(): Map<List<String>, List<Double>> = buildMap {
        val film = Film(league.distinctBy { it.match }.map { World.series(it.day, emptyList()) })
        val pools = league.groupBy { PoolKey(Families.SETUP_DEFENSE.id, it.map, Side.DEFENSE, it.agent, it.ability) }.map { (key, rows) ->
            val spots = rows.first().seen.size
            Pool(key, List(spots) { Habit("spot ${it + 1}") }, rows.map { r -> Line(r.player, r.match, r.answers(), IntArray(r.rounds) { it + 1 }, spots) })
        }
        val learnUntil = film.cut(0.4)
        val temperaments = Study(film, emptyList()).temperaments(pools, learnUntil)
        for (pool in pools) {
            Walk(film, pool).forEach(temperaments.getValue(Study.groupOf(pool.key)), learnUntil until film.matches.size, Study.evidence(pool.key.family)) { p ->
                p.forecasts.forEachIndexed { spot, f ->
                    val range = f.range(12)
                    put(listOf("${p.line.match}", pool.key.ability!!, pool.key.map!!, p.line.who, "${spot + 1}"), listOf(f.probability, f.certainty, range.first.toDouble(), range.last.toDouble()))
                }
            }
        }
    }

    /** In which rounds it was does not matter to a forecast for the next match, so the first ones will do. */
    private fun Row.answers() = LongArray(rounds) { round -> seen.indices.sumOf { spot -> if (round < seen[spot]) 1L shl spot else 0L } }

    /**
     * 160 matches of twenty players. Everybody has spots of their own and changes them after ninety days. Some abilities
     * are used the same way in every match, others come and go, and one is too rare to say how it behaves.
     */
    private fun madeUp(): List<Row> = buildList {
        val luck = Random(2026)
        val kits = listOf(Kit("trapwire", "cypher", 3, steady = 40), Kit("recon-bolt", "sova", 2, steady = 4), Kit("alarmbot", "killjoy", 1, steady = 12))
        var day = 0
        repeat(160) { match ->
            day += luck.nextInt(4)
            val map = listOf("haven", "lotus")[luck.nextInt(2)]
            for (player in (0 until 20).shuffled(luck).take(10).sorted()) {
                val kit = kits[if (player < 10) 0 else if (player < 18) 1 else 2]
                val rounds = 8 + luck.nextInt(6)
                val seen = List(kit.spots) { spot ->
                    val usual = Random("$player $map $spot ${day / 90}".hashCode()).let { if (it.nextInt(4) == 0) 0.6 + 0.35 * it.nextDouble() else 0.3 * it.nextDouble() }
                    val today = luck.around(usual, kit.steady)
                    (1..rounds).count { luck.nextDouble() < today }
                }
                add(Row(match, day, kit.ability, kit.agent, map, "player$player", rounds, seen))
            }
        }
    }

    /** A Beta distribution with whole parameters: the a-th smallest of a + b - 1 rolls of the dice. */
    private fun Random.around(mean: Double, steady: Int): Double {
        val a = (mean * steady).roundToInt().coerceAtLeast(1)
        val b = ((1 - mean) * steady).roundToInt().coerceAtLeast(1)
        return List(a + b - 1) { nextDouble() }.sorted()[a - 1]
    }

    private fun file(name: String): List<String> = checkNotNull(javaClass.getResource("/rebuild/$name")) { name }.readText().trimEnd().lines()
}

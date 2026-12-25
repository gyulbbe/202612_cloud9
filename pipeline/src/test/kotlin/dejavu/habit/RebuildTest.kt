package dejavu.habit

import dejavu.World
import dejavu.model.Side
import dejavu.store.parMap
import org.junit.jupiter.api.Assumptions.assumeTrue
import org.junit.jupiter.api.io.TempDir
import java.io.File
import java.io.IOException
import java.util.Locale
import java.util.concurrent.TimeUnit
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals

/**
 * Junie, an agent that never saw this code, wrote the forecast once more from docs/METHODOLOGY.md alone. Two programs
 * that share nothing but a page of text have to say the same, or the page does not say what the code does.
 */
class RebuildTest {
    private class Row(val match: Int, val day: Int, val ability: String, val agent: String, val map: String, val player: String, val rounds: Int, val seen: List<Int>) {
        override fun toString() = "$match,$day,$ability,$agent,$map,$player,$rounds,${seen.joinToString(" ")}"
    }

    private class Kit(val ability: String, val agent: String, val spots: Int, val steady: Int)

    /** The league that Junie got. */
    private val known = madeUp(2026)

    @Test
    fun theLeagueIsMadeUp() {
        assertEquals(film(known), file("film.csv"))
    }

    @Test
    fun twoProgramsMakeTheSameForecasts() {
        assertEquals(emptyList(), compare(forecasts(known), file("forecasts.csv")).differences)
    }

    /**
     * In a single league, a sentence can be misread and the numbers still come out the same. Here are forty more, with
     * more maps and with an ability that is sometimes just too rare to learn from.
     */
    @Test
    fun alsoInLeaguesThatJunieNeverSaw(@TempDir folder: File) {
        val python = listOf("python3", "python").firstOrNull(::isPython)
        // Skipped where there is no Python, but never on GitHub: nobody would notice
        assumeTrue(python != null || System.getenv("CI") != null, "Junie's program is written in Python")
        checkNotNull(python) { "No Python 3 here to run Junie's program" }
        // tools/rebuild.mjs puts a newer program to the test
        val program = System.getenv("REBUILD")?.let { File(it).readText() } ?: file("forecast.py").joinToString("\n")
        val leagues = listOf(known) + (1..40).map { madeUp(it, first = 100 * it, rare = 2 + it % 7, maps = 2 + it % 5) }
        val results = leagues.indices.toList().parMap { i -> compare(forecasts(leagues[i]), run(python, program, leagues[i], folder.resolve("$i"))) }
        println("%,d of %,d forecasts are the same, in %d of %d leagues".format(Locale.US, results.sumOf { it.same }, results.sumOf { it.all }, results.count { it.differences.isEmpty() }, results.size))
        assertEquals(emptyList(), results.flatMapIndexed { i, r -> r.differences.take(3).map { "League $i, $it" } })
    }

    private fun isPython(command: String): Boolean = try {
        ProcessBuilder(command, "--version").redirectErrorStream(true).start().run { inputStream.readAllBytes().decodeToString().startsWith("Python 3") && waitFor() == 0 }
    } catch (_: IOException) {
        false
    }

    private fun run(python: String, program: String, league: List<Row>, folder: File): List<String> {
        folder.mkdirs()
        folder.resolve("forecast.py").writeText(program)
        folder.resolve("film.csv").writeText(film(league).joinToString("\n", postfix = "\n"))
        val said = folder.resolve("said.txt")
        val run = ProcessBuilder(python, "forecast.py").directory(folder).redirectErrorStream(true).redirectOutput(said).start()
        // Two programs took a list of values for a list of steps, and their searches had no end
        if (!run.waitFor(1, TimeUnit.MINUTES)) return emptyList<String>().also { run.destroyForcibly().waitFor() }
        check(run.exitValue() == 0) { said.readText() }
        return folder.resolve("forecasts.csv").readLines()
    }

    private class Comparison(val all: Int, val same: Int, val differences: List<String>)

    private fun compare(ours: Map<List<String>, List<Double>>, lines: List<String>): Comparison {
        val theirs = lines.drop(1).associate { line -> line.split(',').let { it.take(5) to it.drop(5).map(String::toDouble) } }
        val (same, different) = (ours.keys + theirs.keys).partition { same(ours[it], theirs[it]) }
        return Comparison(ours.size, same.size, different.map { "$it: we say ${ours[it]}, they say ${theirs[it]}" })
    }

    private fun same(a: List<Double>?, b: List<Double>?) = a?.size == b?.size && a.orEmpty().zip(b.orEmpty()).all { (x, y) -> abs(x - y) < 1e-12 }

    private fun film(league: List<Row>) = listOf("match,day,ability,agent,map,player,rounds,seen") + league.map { it.toString() }

    /** By match, ability, map, player and spot: the chance, how sure we are of it, and the range for twelve rounds. */
    private fun forecasts(league: List<Row>): Map<List<String>, List<Double>> = buildMap {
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
     *
     * @param first the number of the first player. Other players have other habits
     * @param rare how many of them have the rare ability
     */
    private fun madeUp(seed: Int, first: Int = 0, rare: Int = 2, maps: Int = 2): List<Row> = buildList {
        val luck = Random(seed)
        val kits = listOf(Kit("trapwire", "cypher", 3, steady = 40), Kit("recon-bolt", "sova", 2, steady = 4), Kit("alarmbot", "killjoy", 1, steady = 12))
        var day = 0
        repeat(160) { match ->
            day += luck.nextInt(4)
            val map = listOf("haven", "lotus", "ascent", "bind", "split", "icebox")[luck.nextInt(maps)]
            for (player in (first until first + 20).shuffled(luck).take(10).sorted()) {
                val kit = kits[if (player < first + 10) 0 else if (player < first + 20 - rare) 1 else 2]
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

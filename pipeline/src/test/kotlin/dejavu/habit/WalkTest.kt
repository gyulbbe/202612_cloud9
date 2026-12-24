package dejavu.habit

import dejavu.World
import dejavu.engine.Temperament
import dejavu.model.Side
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

/** The promise behind every number on the site: a forecast only knows what happened before it. */
class WalkTest {
    private val temperament = Temperament(strength = 12.0, spread = 8.0, halfLifeDays = 365.0)
    private val film = Film(List(12) { World.series(it, emptyList()) })

    /** Ten ordinary players who do it in one round of ten, and "ace", whose rounds are [ace] match by match. */
    private fun pool(ace: List<Boolean>): Pool = Pool(
        PoolKey("test", World.MAP, Side.DEFENCE, "cypher", "trapwire"), listOf(Habit("A Main")),
        ace.indices.flatMap { m ->
            List(10) { p -> line("player$p", m, LongArray(10) { if (it == p) 1L else 0L }) } + line("ace", m, LongArray(10) { if (ace[m]) 1L else 0L })
        },
    )

    private fun line(who: String, match: Int, rounds: LongArray) = Line(who, match, rounds, IntArray(rounds.size) { it + 1 }, 1)

    private fun forecasts(pool: Pool, window: IntRange = 1..11, evidence: Int = 1): Map<Int, Double> = buildMap {
        Walk(film, pool).forEach(temperament, window, evidence) { if (it.line.who == "ace") put(it.line.match, it.forecasts[0].probability) }
    }

    @Test
    fun aForecastDoesNotChangeWhenTheFutureDoes() {
        val ace = List(12) { true }
        val original = forecasts(pool(ace))
        for (changed in 1..11) {
            val other = forecasts(pool(ace.mapIndexed { m, did -> if (m >= changed) !did else did }))
            for (match in 1..changed) assertEquals(original[match], other[match], "match $match must not know about match $changed")
            if (changed < 11) assertTrue(abs(original.getValue(changed + 1) - other.getValue(changed + 1)) > 0.01, "but match ${changed + 1} should learn from it")
        }
    }

    @Test
    fun aSteadyHabitIsBelievedMoreWithEveryMatch() {
        val all = forecasts(pool(List(12) { true }))
        assertTrue(all.keys.sorted().zipWithNext().all { (a, b) -> all.getValue(b) > all.getValue(a) })
        assertTrue(all.getValue(11) > 0.7)
    }

    @Test
    fun nothingIsSaidWithoutEnoughFilm() {
        assertEquals(setOf(4, 5, 6, 7, 8, 9, 10, 11), forecasts(pool(List(12) { true }), evidence = 40).keys)
    }

    @Test
    fun theWindowMayEndWithTheMatchThatIsStillToBePlayed() {
        val said = ArrayList<Pair<String, Int>>()
        Walk(film, pool(List(12) { true })).forEach(temperament, 12..12, 1, roster = { listOf("ace", "a stranger") }) { said += it.line.who to it.line.rounds.size }
        assertEquals(listOf("ace" to 0), said)
    }

    @Test
    fun aWalkCanOnlyBeTakenOnce() {
        val walk = Walk(film, pool(List(12) { true }))
        walk.forEach(temperament, 1..11, 1) {}
        assertFailsWith<IllegalStateException> { walk.forEach(temperament, 1..11, 1) {} }
    }
}

package dejavu.export

import dejavu.World
import dejavu.engine.Budget
import dejavu.engine.Forecast
import dejavu.engine.Temperament
import dejavu.habit.Families
import dejavu.habit.Habit
import dejavu.habit.Line
import dejavu.habit.Pool
import dejavu.habit.PoolKey
import dejavu.habit.Preview
import dejavu.model.Side
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class KindTest {
    private fun kind(said: Double, league: Double, film: Double, family: String = "defense-setup") = Kind.of(family, Forecast(said, league, 8.0, 40, 4), film)

    @Test
    fun onlyWhatSetsThemApartIsNumbered() {
        assertEquals(Kind.OWN, kind(said = 0.75, league = 0.20, film = 0.9))
        assertEquals(Kind.STANDARD, kind(said = 0.75, league = 0.70, film = 0.8), "everybody does it")
        assertEquals(Kind.PLANT, kind(said = 0.75, league = 0.20, film = 0.9, family = "plant-spot"))
    }

    @Test
    fun aPercentageWeDoNotBelieveIsATrap() {
        assertEquals(Kind.TRAP, kind(said = 0.25, league = 0.20, film = 0.5))
        assertEquals(Kind.STANDARD, kind(said = 0.36, league = 0.33, film = 0.38), "film and forecast agree")
        assertNull(kind(said = 0.05, league = 0.05, film = 0.1), "nobody would have noticed it")
    }

    private fun preview(key: PoolKey, habits: List<String>, vararg said: Double) = Preview(
        Pool(key, habits.map { Habit(it) }, emptyList()), Line("ace", 7, LongArray(0), IntArray(0), habits.size), emptyList(),
        DoubleArray(said.size) { 0.1 }, Array(said.size) { Forecast(said[it], 0.1, 8.0, 3, 3) }, DoubleArray(said.size), Budget.INDIFFERENT, Temperament(16.0, 32.0, 60.0),
    )

    private fun trip(agent: String?, map: String = World.MAP) = preview(PoolKey("defense-setup", map, Side.DEFENSE, agent, "trapwire"), listOf("A Main"), 0.8)

    @Test
    fun habitsOnAnAgentTheyWillHardlyPickAreLeftOut() {
        val picks = Picks(listOf(preview(PoolKey(Families.AGENTS.id, World.MAP, null, null, null), listOf("cypher", "viper", "sova"), 0.7, 0.2, 0.1)))
        assertEquals(0.7, picks.chance(trip("cypher")))
        assertTrue(picks.isWorthSaying(trip("viper")))
        assertFalse(picks.isWorthSaying(trip("sova")))
        assertFalse(picks.isWorthSaying(trip("deadlock")), "never seen on it")
        assertTrue(picks.isWorthSaying(trip("sova", map = "bind")), "we do not know what they pick there")
        assertTrue(picks.isWorthSaying(trip(null)), "a plant does not depend on the agent")
    }
}

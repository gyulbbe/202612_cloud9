package dejavu.answer

import dejavu.World
import dejavu.habit.Film
import dejavu.maps.Atlas
import dejavu.model.Cast
import dejavu.model.Plant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class TellsTest {
    private val sites = Atlas[World.MAP].sites.map { it.at }

    /** The attack goes to all sites in turn. Before every attack on the last one, somebody puts [ability] on the first. */
    private fun tells(ability: String, agent: String) = TellBook(
        Film(
            List(30) { day ->
                World.series(day, List(12) { n ->
                    World.round(
                        players = World.players("red", "blue", attackers = listOf(agent, "sova", "omen", "breach", "viper")),
                        casts = if (n % 3 == 2) listOf(Cast(0, 2f, ability, sites[0], null)) else emptyList(), plant = Plant(40f, sites[n % 3], 1),
                    )
                })
            },
        ),
    ).tells.values

    @Test
    fun readsWhereTheAttackGoesFromWhatDefendersSee() {
        val tell = tells("haunt", "fade").single()
        assertEquals(120, tell.rounds)
        assertTrue(tell.sites[2] > 0.9 && tell.base[2] in 0.3..0.36, "was ${tell.sites[2]} instead of ${tell.base[2]}")
    }

    @Test
    fun saysNothingAboutATrapThatNobodySees() = assertTrue(tells("shear", "vyse").isEmpty())
}

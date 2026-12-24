package dejavu.export

import dejavu.World
import dejavu.habit.Film
import dejavu.habit.PoolKey
import dejavu.habit.SETUP_ENDS
import dejavu.habit.UtilitySpots
import dejavu.maps.Atlas
import dejavu.maps.screenX
import dejavu.maps.screenY
import dejavu.model.Cast
import dejavu.model.Point
import dejavu.model.Side
import kotlin.math.cos
import kotlin.math.sin
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class OpponentTest {
    private val sites = Atlas[World.MAP].sites.map { it.at }

    private fun degrees(d: Int) = Point(cos(Math.toRadians(d.toDouble())).toFloat(), sin(Math.toRadians(d.toDouble())).toFloat())

    /** The defending Viper of "blue" casts a wall from the first site, once per match, looking in these directions. */
    private fun aims(vararg looks: Int): Aims = Aims(
        Film(looks.mapIndexed { day, d ->
            World.series(day, listOf(World.round(players = World.players("red", "blue", "viper"), casts = listOf(Cast(5, 2f, "toxic-screen", sites[0], degrees(d))))))
        }),
    )

    private fun wall(aims: Aims, before: Int) = aims.of(PoolKey("defense-setup", World.MAP, Side.DEFENSE, "viper", "toxic-screen"), "blue-0", sites[0], before)

    @Test
    fun aWallAlwaysCastTheSameWayHasADirection() {
        // The game's x-axis points up on the minimap, so looking along it means minus 90 degrees on the screen.
        assertEquals(-90, wall(aims(0, 4, -4, 0), before = 4))
        assertEquals(0, wall(aims(90, 90, 90), before = 3))
    }

    @Test
    fun noDirectionWithoutAgreementOrWithoutEnoughEarlierMatches() {
        assertNull(wall(aims(0, 90, 180, 270), before = 4))
        assertNull(wall(aims(0, 0, 0, 0), before = 2), "only two of them were played before")
    }

    @Test
    fun theAverageTeamIsShownForItsRecentHabitsOnly() {
        val trip = listOf(Cast(5, -5f, "trapwire", sites[0], null))
        val other = listOf(Cast(5, -5f, "trapwire", sites[2], null))
        // Two years ago everybody tripped site A; since then it has been site C.
        val film = Film(List(400) { i -> World.series(if (i < 200) i / 10 else 700 + i / 10, listOf(World.round(casts = if (i < 200) trip else other))) })
        val pools = UtilitySpots(Side.DEFENSE, -45f, SETUP_ENDS, "defense-setup", "Setup").pools(film, film.matches.size)
        val shown = Defaults(film, film.matches.size, pools).of(World.MAP, Side.DEFENSE)
        assertEquals(1, shown.size)
        assertEquals(1.0, shown[0].rate)
        assertEquals(200, shown[0].rounds)
        assertEquals("cypher", shown[0].agent)
        assertTrue(Point(shown[0].x.toFloat(), shown[0].y.toFloat()).distanceTo(Point(sites[2].screenX.toFloat(), sites[2].screenY.toFloat())) < 100)
        assertTrue(Defaults(film, film.matches.size, pools).of(World.MAP, Side.ATTACK).isEmpty())
    }
}

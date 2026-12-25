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
import dejavu.rehearse.Grounds
import kotlin.math.cos
import kotlin.math.sin
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class OpponentTest {
    private val sites = Atlas[World.MAP].sites.map { it.at }

    private fun degrees(d: Int) = Point(cos(Math.toRadians(d.toDouble())).toFloat(), sin(Math.toRadians(d.toDouble())).toFloat())

    /** The defending Viper of "blue" casts these walls, one per match. */
    private fun season(walls: List<Cast>): Film = Film(walls.mapIndexed { day, wall -> World.series(day, listOf(World.round(players = World.players("red", "blue", "viper"), casts = listOf(wall)))) })

    private fun wall(at: Point = sites[0], look: Int = 0, second: Float = 2f) = Cast(5, second, "toxic-screen", at, degrees(look))

    private fun looks(vararg looks: Int): Film = season(looks.map { wall(look = it) })

    private fun walls(film: Film, before: Int) = Uses(film).of(PoolKey("defense-setup", World.MAP, Side.DEFENSE, "viper", "toxic-screen"), "blue-0", sites[0], before)

    @Test
    fun aWallAlwaysCastTheSameWayHasADirection() {
        // The game's x-axis points up on the minimap, so looking along it means minus 90 degrees on the screen.
        assertEquals(-90, walls(looks(0, 4, -4, 0), before = 4).aim())
        assertEquals(0, walls(looks(90, 90, 90), before = 3).aim())
    }

    @Test
    fun noDirectionWithoutAgreementOrWithoutEnoughEarlierMatches() {
        assertNull(walls(looks(0, 90, 180, 270), before = 4).aim())
        assertNull(walls(looks(0, 0, 0, 0), before = 2).aim(), "only two of them were played before")
    }

    @Test
    fun theUsualMomentIsTheOneInTheMiddle() {
        val film = season(listOf(-20f, 9f, -17.6f, -18f, -16f).map { wall(second = it) } + wall(at = sites[2], second = 1f))
        assertEquals(-18, walls(film, before = 6).second(), "one late wall and one somewhere else change nothing")
        assertNull(walls(film, before = 2).second())
    }

    @Test
    fun theAverageTeamIsShownForItsRecentHabitsOnly() {
        val trip = listOf(Cast(5, -5f, "trapwire", sites[0], null))
        val other = listOf(Cast(5, -5f, "trapwire", sites[2], null))
        // Two years ago everybody tripped site A; since then it has been site C.
        val film = Film(List(400) { i -> World.series(if (i < 200) i / 10 else 700 + i / 10, listOf(World.round(casts = if (i < 200) trip else other))) })
        val pools = UtilitySpots(Side.DEFENSE, -45f, SETUP_ENDS, "defense-setup", "Setup").pools(film, film.matches.size)
        val shown = Defaults(film, Grounds(film), film.matches.size, pools).of(World.MAP, Side.DEFENSE)
        assertEquals(1, shown.size)
        assertEquals(1.0, shown[0].rate)
        assertEquals(200, shown[0].rounds)
        assertEquals("cypher", shown[0].agent)
        assertTrue(Point(shown[0].x.toFloat(), shown[0].y.toFloat()).distanceTo(Point(sites[2].screenX.toFloat(), sites[2].screenY.toFloat())) < 100)
        assertTrue(Defaults(film, Grounds(film), film.matches.size, pools).of(World.MAP, Side.ATTACK).isEmpty())
    }
}

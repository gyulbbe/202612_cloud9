package dejavu.export

import dejavu.habit.Clip
import dejavu.habit.Film
import dejavu.habit.PoolKey
import dejavu.habit.SETUP_ENDS
import dejavu.maps.Kit
import dejavu.model.Cast
import dejavu.model.Point
import kotlin.math.atan2
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.roundToInt

/** Every time the players used something, to find out what the uses behind one habit have in common. */
class Uses(film: Film) {
    private val clips: Map<String, List<Clip>> = HashMap<String, ArrayList<Clip>>().also { by ->
        for (c in film.clips) for (p in c.round.players) by.getOrPut(p.id) { ArrayList() } += c
    }

    /** What [who] did with this ability around [spot] in the matches before [before]. */
    fun of(key: PoolKey, who: String, spot: Point, before: Int): List<Cast> = clips[who].orEmpty().flatMap { clip ->
        val slot = if (clip.match < before && clip.game.map == key.map) key.side!!.slots.firstOrNull { clip.round.players[it].id == who && clip.round.players[it].agent == key.agent } else null
        if (slot == null) emptyList() else clip.round.casts.filter { it.slot == slot && it.ability == key.ability && it.time < SETUP_ENDS && it.at.distanceTo(spot) <= REACH }
    }

    companion object {
        /** The distance at which a use still counts towards a spot, plus the arm's length that spots are moved ahead. */
        private const val REACH = 600f
    }
}

/** Fewer uses than this could look alike by chance. */
private const val ENOUGH = 3

/** Length of the mean direction: 1 when they always face the same way, 0 when they face anywhere. */
private const val STEADY = 0.85

/**
 * Which way a player faces: the line of a wall, the flight of a dart, what a turret covers. In degrees on the screen,
 * clockwise from "to the right". Null when it does not matter for this utility, or when it is another way every time.
 */
fun List<Cast>.aim(): Int? {
    val aims = filter { Kit.isAimed(it.ability) }.mapNotNull { it.aim }
    // The minimap is turned a quarter, see Maps.kt.
    val x = aims.sumOf { it.y.toDouble() }
    val y = aims.sumOf { -it.x.toDouble() }
    if (aims.size < ENOUGH || hypot(x, y) / aims.size < STEADY) return null
    return Math.toDegrees(atan2(y, x)).roundToInt()
}

/** The second at which it usually happens: half of the time earlier, half of the time later. Negative while the barriers are up. */
fun List<Cast>.second(): Int? = if (size < ENOUGH) null else floor(map { it.time }.sorted()[size / 2]).toInt()

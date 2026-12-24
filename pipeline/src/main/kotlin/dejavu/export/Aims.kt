package dejavu.export

import dejavu.habit.Clip
import dejavu.habit.Film
import dejavu.habit.PoolKey
import dejavu.habit.SETUP_ENDS
import dejavu.maps.Kit
import dejavu.model.Point
import kotlin.math.atan2
import kotlin.math.hypot
import kotlin.math.roundToInt

/** Which way a player faces when using utility from a spot: the line of a wall, the flight of a dart, what a turret covers. */
class Aims(film: Film) {
    private val clips: Map<String, List<Clip>> = HashMap<String, ArrayList<Clip>>().also { by ->
        for (c in film.clips) for (p in c.round.players) by.getOrPut(p.id) { ArrayList() } += c
    }

    /**
     * Degrees on the screen, clockwise from "to the right", from matches before [before].
     * Null when it does not matter for this utility, or when they face somewhere else every time.
     */
    fun of(key: PoolKey, who: String, spot: Point, before: Int): Int? {
        val ability = key.ability!!
        if (!Kit.isAimed(ability)) return null
        var n = 0
        var x = 0.0
        var y = 0.0
        for (clip in clips[who].orEmpty()) {
            if (clip.match >= before || clip.game.map != key.map) continue
            val slot = key.side!!.slots.firstOrNull { clip.round.players[it].id == who && clip.round.players[it].agent == key.agent } ?: continue
            for (cast in clip.round.casts) {
                if (cast.slot != slot || cast.ability != ability || cast.time >= SETUP_ENDS || cast.aim == null) continue
                if (cast.at.distanceTo(spot) > REACH) continue
                n++
                // The minimap is turned a quarter, see Maps.kt.
                x += cast.aim.y
                y -= cast.aim.x
            }
        }
        if (n < ENOUGH || hypot(x, y) / n < STEADY) return null
        return Math.toDegrees(atan2(y, x)).roundToInt()
    }

    companion object {
        private const val ENOUGH = 3

        /** Length of the mean direction: 1 when they always face the same way, 0 when they face anywhere. */
        private const val STEADY = 0.85

        /** The distance at which a use still counts towards a spot, plus the arm's length that spots are moved ahead. */
        private const val REACH = 600f
    }
}

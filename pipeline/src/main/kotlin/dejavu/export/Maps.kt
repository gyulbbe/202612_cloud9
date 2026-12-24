package dejavu.export

import dejavu.habit.Film
import dejavu.maps.Atlas
import dejavu.maps.Footprint
import dejavu.model.Point
import dejavu.store.parMap
import kotlinx.serialization.Serializable
import kotlin.math.roundToInt

/**
 * The screen shows maps the way the in-game minimap does: the game's Y axis runs to the right and its X axis up.
 * Everything we export is already turned that way, in centimetres, with y growing downwards like on any screen.
 */
val Point.screenX: Int get() = y.roundToInt()
val Point.screenY: Int get() = -x.roundToInt()

@Serializable
class PlaceDto(val label: String, val x: Int, val y: Int)

@Serializable
class MapDto(
    val id: String,
    val name: String,
    /** x, y, width, height of the drawing in centimetres. */
    val box: List<Int>,
    val sites: List<PlaceDto>,
    val callouts: List<PlaceDto>,
    /** SVG paths from "somebody has been here" to "everybody runs through here". */
    val floor: List<String>,
    val rounds: Int,
)

object Maps {
    /**
     * Visits per square metre and thousand rounds that make a place floor. Between two sightings we draw a straight
     * line, which now and then cuts a corner through a wall; those stray visits stay well below this.
     */
    private const val FLOOR = 10.0

    fun of(film: Film): List<MapDto> = film.clips.groupBy { it.game.map }.toList().sortedBy { it.first }.parMap { (map, clips) ->
        val foot = Footprint.of(clips)
        val floor = maxOf(FLOOR * clips.size / 1000, 1.5)
        val levels = listOf(foot.walls(floor), foot.traffic(foot.busiest(0.45, floor)), foot.traffic(foot.busiest(0.15, floor)))
        val all = levels.first().flatten()
        val left = all.minOf { it.screenX } - 150
        val top = all.minOf { it.screenY } - 150
        val sheet = Atlas[map]
        MapDto(
            id = map,
            name = map.replaceFirstChar(Char::uppercase),
            box = listOf(left, top, all.maxOf { it.screenX } + 150 - left, all.maxOf { it.screenY } + 150 - top),
            sites = sheet.sites.map { PlaceDto(it.site, it.at.screenX, it.at.screenY) },
            callouts = sheet.callouts.map { PlaceDto(it.label, it.at.screenX, it.at.screenY) },
            floor = levels.map(::path),
            rounds = clips.size,
        )
    }

    private fun path(rings: List<List<Point>>): String = buildString {
        for (ring in rings) {
            var px = ring[0].screenX
            var py = ring[0].screenY
            append('M').append(px).append(' ').append(py).append('l')
            for (i in 1 until ring.size) {
                val x = ring[i].screenX
                val y = ring[i].screenY
                if (i > 1) append(' ')
                append(x - px).append(' ').append(y - py)
                px = x
                py = y
            }
            append('z')
        }
    }
}

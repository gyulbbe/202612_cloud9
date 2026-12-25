package dejavu.maps

import dejavu.model.Point
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlin.math.roundToInt

@Serializable
data class Site(val site: String, val x: Float, val y: Float) {
    val at: Point get() = Point(x, y)
}

@Serializable
data class Callout(val zone: String, val name: String, val x: Float, val y: Float) {
    val at: Point get() = Point(x, y)

    /** What a player would say, for example "A Main" or "Attacker Spawn". */
    val label: String
        get() = when (zone) {
            "Attacker Side" -> "Attacker $name"
            "Defender Side" -> "Defender $name"
            else -> "$zone $name"
        }
}

@Serializable
data class MapSheet(val map: String, val sites: List<Site>, val callouts: List<Callout>) {
    fun nearestSite(p: Point): Int = sites.indices.minBy { sites[it].at.distanceTo(p) }
    fun nearestCallout(p: Point): Int = callouts.indices.minBy { callouts[it].at.distanceTo(p) }
    fun label(p: Point): String = callouts[nearestCallout(p)].label
}

@Serializable
private data class AtlasFile(val note: String, val maps: List<MapSheet>)

/** Bomb sites and callouts of every map in the data. */
object Atlas {
    private val sheets: Map<String, MapSheet> by lazy {
        val text = checkNotNull(Atlas::class.java.getResource("/maps.json")) { "maps.json is missing" }.readText()
        Json.decodeFromString<AtlasFile>(text).maps.associateBy { it.map }
    }

    operator fun get(map: String): MapSheet = checkNotNull(sheets[map]) { "no map sheet for '$map'" }
    operator fun contains(map: String): Boolean = map in sheets
    val maps: Set<String> get() = sheets.keys
}

/**
 * The screen shows maps the way the in-game minimap does: the game's Y axis runs to the right and its X axis up.
 * Everything we export is already turned that way, in centimeters, with y growing downwards like on any screen.
 */
val Point.screenX: Int get() = y.roundToInt()
val Point.screenY: Int get() = -x.roundToInt()

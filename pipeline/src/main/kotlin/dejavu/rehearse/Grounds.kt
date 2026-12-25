package dejavu.rehearse

import dejavu.habit.Film
import dejavu.maps.Atlas
import dejavu.maps.Footprint
import dejavu.maps.MapSheet
import dejavu.maps.screenX
import dejavu.maps.screenY
import dejavu.model.Point
import dejavu.rehearsal.Callouts
import dejavu.rehearsal.Floor
import dejavu.rehearsal.Place
import dejavu.rehearsal.Spot

/** The floor plan of one map, and what players call the places on it. */
class Ground(val footprint: Footprint, sheet: MapSheet) {
    val callouts: Callouts = Callouts(sheet.callouts.map { Place(it.label, it.at.spot) }, footprint.walls.takeIf { it.isNotEmpty() }?.let { rings -> Floor.of(rings.map { ring -> ring.map { it.spot } }) })

    fun label(p: Point): String = callouts.at(p.spot).name

    /** A name for each of [points], with as many words as it takes to tell them apart: "A Lobby near A Main", "C Site near C Window, left". */
    fun labels(points: List<Point>): List<String> {
        val short = points.map(::label)
        val longer = points.mapIndexed { i, p -> if (short.count { it == short[i] } == 1) short[i] else "${short[i]} near ${beside(p, short[i])}" }
        return longer.mapIndexed { i, name ->
            val same = longer.indices.filter { longer[it] == name }.map(points::get)
            if (same.size == 1) name else "$name, ${whereAmong(same, points[i])}"
        }
    }

    private fun beside(p: Point, name: String): String = callouts.places.filter { it.name != name }.minBy { it.spot.metersTo(p.spot) }.name

    /** Where [p] is among [all] on the map as it is drawn. */
    private fun whereAmong(all: List<Point>, p: Point): String {
        val (xs, ys) = all.map { it.screenX } to all.map { it.screenY }
        val sideBySide = xs.max() - xs.min() >= ys.max() - ys.min()
        return when (all.sortedBy { if (sideBySide) it.screenX else it.screenY }.indexOf(p)) {
            0 -> if (sideBySide) "left" else "upper"
            all.lastIndex -> if (sideBySide) "right" else "lower"
            else -> "middle"
        }
    }
}

/** All maps, each drawn once from all the film there is. Where the walls are tells nobody what a team will do next. */
class Grounds(film: Film) {
    private val grounds = film.clips.groupBy { it.game.map }.mapValues { (map, clips) -> lazy { Ground(Footprint.of(clips.map { it.round }), Atlas[map]) } }

    val maps: List<String> = grounds.keys.sorted()

    operator fun get(map: String): Ground = grounds.getValue(map).value
}

val Point.spot: Spot get() = Spot(screenX, screenY)

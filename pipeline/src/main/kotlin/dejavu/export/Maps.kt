package dejavu.export

import dejavu.maps.Atlas
import dejavu.maps.screenX
import dejavu.maps.screenY
import dejavu.model.Point
import dejavu.rehearse.Grounds
import dejavu.store.parMap

object Maps {
    fun of(grounds: Grounds): List<MapDto> = grounds.maps.parMap { map ->
        val foot = grounds[map].footprint
        val levels = listOf(foot.walls, foot.busiest(0.45), foot.busiest(0.15))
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
            rounds = foot.rounds,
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

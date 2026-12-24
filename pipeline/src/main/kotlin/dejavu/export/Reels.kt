package dejavu.export

import dejavu.habit.Clip
import dejavu.habit.Film
import dejavu.maps.Kit
import dejavu.maps.screenX
import dejavu.maps.screenY
import dejavu.model.Point
import dejavu.model.Side
import kotlin.math.floor
import kotlin.math.roundToInt

object Reels {
    private data class Cell(val match: Int, val side: Int, val player: Int, val what: Int, val band: Int, val x: Int, val y: Int)

    fun of(film: Film, rosters: Rosters, team: String, dto: (Int) -> MatchDto): List<ReelDto> =
        film.clips.filter { it.round.attackers == team || it.round.defenders == team }.groupBy { it.game.map }.toSortedMap().map { (map, clips) ->
            reel(rosters, team, map, clips, dto)
        }

    private fun reel(rosters: Rosters, team: String, map: String, clips: List<Clip>, dto: (Int) -> MatchDto): ReelDto {
        val matches = clips.map { it.match }.distinct()
        val players = ArrayList<String>()
        val names = ArrayList<String>()
        fun side(c: Clip) = if (c.round.attackers == team) Side.ATTACK else Side.DEFENSE
        fun <T> ArrayList<T>.at(v: T): Int = indexOf(v).takeIf { it >= 0 } ?: size.also { add(v) }
        for (c in clips) for (s in side(c).slots) players.at(c.round.players[s].id)

        val casts = HashMap<Cell, Int>()
        val kills = HashMap<Cell, Int>()
        val operator = HashMap<Cell, Int>()
        for (c in clips) {
            val side = side(c)
            val m = matches.indexOf(c.match)
            fun cell(slot: Int, what: String, band: Int, at: Point) = Cell(m, side.ordinal, players.at(c.round.players[slot].id), names.at(what), band, meters(at.screenX), meters(at.screenY))
            for (cast in c.round.casts) if (cast.slot in side.slots && Kit.isPositional(cast.ability)) {
                casts.merge(cell(cast.slot, cast.ability, if (cast.time < 15) 0 else if (cast.time < 40) 1 else 2, cast.ahead(150f)), 1, Int::plus)
            }
            for (k in c.round.kills) if (k.killer in side.slots && k.weapon != null) {
                val at = c.round.track.at(k.time.toInt(), k.killer) ?: continue
                kills.merge(cell(k.killer, k.weapon, if (k.time < 15) 0 else if (k.time < 40) 1 else 2, at), 1, Int::plus)
            }
            for (t in 0..minOf(c.round.end.toInt(), 80)) for (s in side.slots) if (c.round.track.isAlive(t, s) && c.round.track.holdsOperator(t, s)) {
                val at = c.round.track.at(t, s) ?: continue
                operator.merge(cell(s, "operator", if (t < 20) 0 else if (t < 40) 1 else 2, at), 1, Int::plus)
            }
        }
        return ReelDto(
            team, map, matches.map(dto), matches.map { m -> clips.first { it.match == m }.game.patch },
            players.map { PersonDto(it, rosters.name(it)) },
            matches.map { m ->
                val c = clips.first { it.match == m }
                players.map { id -> side(c).slots.firstOrNull { c.round.players[it].id == id }?.let { c.round.players[it].agent } ?: "" }
            },
            matches.map { m -> Side.entries.map { s -> clips.count { it.match == m && side(it) == s } } },
            matches.map { m -> Side.entries.map { s -> clips.filter { it.match == m && side(it) == s }.sumOf { it.round.end.roundToInt() } } },
            names, columns(casts), columns(kills), columns(operator),
        )
    }

    private fun meters(centimeters: Int): Int = floor(centimeters / 100.0).toInt()

    private fun columns(cells: Map<Cell, Int>): CellsDto {
        val rows = cells.entries.sortedWith(compareBy({ it.key.match }, { it.key.side }, { it.key.player }, { it.key.what }, { it.key.band }, { it.key.x }, { it.key.y }))
        return CellsDto(
            rows.map { it.key.match }, rows.map { it.key.side }, rows.map { it.key.player }, rows.map { it.key.what },
            rows.map { it.key.band }, rows.map { it.key.x }, rows.map { it.key.y }, rows.map { it.value },
        )
    }
}

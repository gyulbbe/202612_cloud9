package dejavu.export

import dejavu.habit.Clip
import dejavu.habit.Film
import dejavu.maps.Kit
import dejavu.model.Point
import dejavu.model.Side
import kotlinx.serialization.Serializable
import kotlin.math.floor

/** Counts per square metre, written as columns because that compresses best. */
@Serializable
class CellsDto(
    /** Index into [ReelDto.matches]. */
    val match: List<Int>,
    /** 0 = attack, 1 = defence. */
    val side: List<Int>,
    /** Index into [ReelDto.players]. */
    val player: List<Int>,
    /** Index into [ReelDto.names]: an ability or a weapon. */
    val what: List<Int>,
    /** 0 = before 0:15, 1 = until 0:40, 2 = later. For the Operator: 0:00–0:20, 0:20–0:40, later. */
    val band: List<Int>,
    val x: List<Int>,
    val y: List<Int>,
    val n: List<Int>,
)

/** What one team did on one map, counted per square metre: the picture every scouting tool draws. */
@Serializable
class ReelDto(
    val team: String,
    val map: String,
    val matches: List<MatchDto>,
    val patches: List<String>,
    val players: List<PersonDto>,
    /** Agent of every player in every match, "" when they did not play. */
    val agents: List<List<String>>,
    /** Rounds per match on attack and on defence. */
    val rounds: List<List<Int>>,
    val names: List<String>,
    val casts: CellsDto,
    val kills: CellsDto,
    /** Seconds spent with an Operator in hand. */
    val operator: CellsDto,
)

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
        fun side(c: Clip) = if (c.round.attackers == team) Side.ATTACK else Side.DEFENCE
        fun <T> ArrayList<T>.at(v: T): Int = indexOf(v).takeIf { it >= 0 } ?: size.also { add(v) }
        for (c in clips) for (s in side(c).slots) players.at(c.round.players[s].id)

        val casts = HashMap<Cell, Int>()
        val kills = HashMap<Cell, Int>()
        val operator = HashMap<Cell, Int>()
        for (c in clips) {
            val side = side(c)
            val m = matches.indexOf(c.match)
            fun cell(slot: Int, what: String, band: Int, at: Point) = Cell(m, side.ordinal, players.at(c.round.players[slot].id), names.at(what), band, metres(at.screenX), metres(at.screenY))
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
            names, columns(casts), columns(kills), columns(operator),
        )
    }

    private fun metres(centimetres: Int): Int = floor(centimetres / 100.0).toInt()

    private fun columns(cells: Map<Cell, Int>): CellsDto {
        val rows = cells.entries.sortedWith(compareBy({ it.key.match }, { it.key.side }, { it.key.player }, { it.key.what }, { it.key.band }, { it.key.x }, { it.key.y }))
        return CellsDto(
            rows.map { it.key.match }, rows.map { it.key.side }, rows.map { it.key.player }, rows.map { it.key.what },
            rows.map { it.key.band }, rows.map { it.key.x }, rows.map { it.key.y }, rows.map { it.value },
        )
    }
}

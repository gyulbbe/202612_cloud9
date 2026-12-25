package dejavu.model

import dejavu.engine.Money

/** Which half of the round a team is playing. Attackers always take player slots 0..4, defenders 5..9. */
enum class Side(val slots: IntRange) {
    ATTACK(0..4),
    DEFENSE(5..9);

    val other: Side get() = if (this == ATTACK) DEFENSE else ATTACK
}

/** A point on the map in game units (1 unit = 1 cm). */
data class Point(val x: Float, val y: Float) {
    fun distanceTo(o: Point): Float = kotlin.math.hypot(x - o.x, y - o.y)
}

data class Team(val id: String, val name: String)

/** One player as they entered the round: who they are, what they play and what they bought. */
data class Player(
    val id: String,
    val name: String,
    val agent: String,
    val money: Int,
    val loadout: Int,
    val items: List<String>,
)

/**
 * One use of an ability.
 *
 * @property time seconds since the barriers dropped; negative while setting up
 * @property aim unit vector of where the player was looking, or null when the supplement had no frame
 */
data class Cast(val slot: Int, val time: Float, val ability: String, val at: Point, val aim: Point?) {
    /** Placed utility ends up in front of the player, so habits are measured slightly ahead of where they stood. */
    fun ahead(units: Float): Point = if (aim == null) at else Point(at.x + aim.x * units, at.y + aim.y * units)
}

data class Kill(val time: Float, val killer: Int, val victim: Int, val weapon: String?)

/** Where everybody was, once per second. */
class Track(val seconds: Int, private val xy: ShortArray, private val alive: ShortArray, private val operator: ShortArray, private val sighted: ShortArray) {
    /** Position of [slot] at second [t] (0 = barriers drop), or null when unknown. */
    fun at(t: Int, slot: Int): Point? {
        val i = index(t, slot)
        val x = xy[i]
        return if (x == MISSING) null else Point(x.toFloat(), xy[i + 1].toFloat())
    }

    fun isAlive(t: Int, slot: Int): Boolean = alive[clamp(t)].toInt() shr slot and 1 == 1
    fun holdsOperator(t: Int, slot: Int): Boolean = operator[clamp(t)].toInt() shr slot and 1 == 1

    /** Whether the feed shows [slot] there. If not, the position is somewhere on a straight line between two that it does show. */
    fun isSighted(t: Int, slot: Int): Boolean = sighted[clamp(t)].toInt() shr slot and 1 == 1

    private fun clamp(t: Int) = (t - FIRST).coerceIn(0, seconds - 1)
    private fun index(t: Int, slot: Int) = (clamp(t) * 10 + slot) * 2

    internal fun raw() = listOf(xy, alive, operator, sighted)

    companion object {
        /** Tracks start this many seconds before the barriers drop. */
        const val FIRST = -5
        const val MISSING: Short = Short.MIN_VALUE
    }
}

data class Plant(val time: Float, val at: Point, val slot: Int)

enum class WinType { ELIMINATION, DEFUSE, EXPLOSION, TIME, OTHER }

/** One completed round, ready for analysis. Times are seconds since the barriers dropped. */
class Round(
    val number: Int,
    val startedAt: Long,
    val end: Float,
    val attackers: String,
    val defenders: String,
    val attackersWon: Boolean,
    val winType: WinType,
    val plant: Plant?,
    val players: List<Player>,
    val casts: List<Cast>,
    val kills: List<Kill>,
    val track: Track,
) {
    fun team(side: Side): String = if (side == Side.ATTACK) attackers else defenders
    fun loadout(side: Side): Int = side.slots.sumOf { players[it].loadout }

    fun money(side: Side): Money = when {
        pistol -> Money.PISTOL
        loadout(side) < ECO -> Money.ECO
        loadout(side) < FULL_BUY -> Money.HALF
        else -> Money.FULL
    }

    /** Both teams could buy what they wanted, so tactics rather than money decide the round. */
    val fullBuy: Boolean get() = loadout(Side.ATTACK) >= FULL_BUY && loadout(Side.DEFENSE) >= FULL_BUY
    val pistol: Boolean get() = number == 1 || number == 13

    companion object {
        /** Credits of equipment on a whole team. Drawn by hand: docs/METHODOLOGY.md shows what changes when they move. */
        const val FULL_BUY = 18_000
        const val ECO = 10_000
    }
}

class Game(val id: String, val number: Int, val map: String, val patch: String, val rounds: List<Round>)

/** One match between two teams: up to five maps on one day. */
class Series(val id: String, val startedAt: Long, val event: String, val teams: List<Team>, val games: List<Game>)

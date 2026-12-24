package dejavu

import dejavu.model.Cast
import dejavu.model.Game
import dejavu.model.Kill
import dejavu.model.Plant
import dejavu.model.Player
import dejavu.model.Point
import dejavu.model.Round
import dejavu.model.Series
import dejavu.model.Team
import dejavu.model.Track
import dejavu.model.WinType

/**
 * A small made-up league. The licensed match data never enters the repository, so every test plays its own rounds.
 */
object World {
    const val DAY = 86_400_000L
    const val MAP = "haven"

    /** Five players per side. Slot 5 anchors a site on [sentinel]. */
    fun players(
        attack: String,
        defense: String,
        sentinel: String = "cypher",
        loadout: Int = 4_000,
        attackers: List<String> = listOf("jett", "sova", "omen", "breach", "viper"),
    ): List<Player> {
        val agents = attackers + listOf(sentinel, "omen", "sova", "jett", "skye")
        return List(10) { slot ->
            val team = if (slot < 5) attack else defense
            Player("$team-${slot % 5}", "$team ${slot % 5}", agents[slot], money = 0, loadout = loadout, items = listOf("vandal"))
        }
    }

    /** Everybody stands still at [where] for the whole round. */
    fun still(where: (Int) -> Point): Track {
        val seconds = 146
        val xy = ShortArray(seconds * 20)
        for (s in 0 until seconds) for (slot in 0 until 10) {
            xy[(s * 10 + slot) * 2] = where(slot).x.toInt().toShort()
            xy[(s * 10 + slot) * 2 + 1] = where(slot).y.toInt().toShort()
        }
        return Track(seconds, xy, ShortArray(seconds) { 0x3FF }, ShortArray(seconds))
    }

    fun round(
        number: Int = 2,
        attack: String = "red",
        defense: String = "blue",
        attackersWon: Boolean = false,
        players: List<Player> = players(attack, defense),
        casts: List<Cast> = emptyList(),
        kills: List<Kill> = emptyList(),
        plant: Plant? = null,
        track: Track = still { Point(0f, 0f) },
    ) = Round(number, 0L, 90f, attack, defense, attackersWon, WinType.ELIMINATION, plant, players, casts, kills, track)

    fun series(day: Int, rounds: List<Round>, map: String = MAP, guest: String = "blue"): Series =
        Series("s$day", day * DAY, "Test Cup", listOf(Team("red", "Red"), Team(guest, guest.replaceFirstChar(Char::uppercase))), listOf(Game("g$day", 1, map, "11.0", rounds)))
}

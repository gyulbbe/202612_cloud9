package dejavu

import dejavu.habit.Film
import dejavu.maps.Atlas
import dejavu.model.Cast
import dejavu.model.Kill
import dejavu.model.Plant
import dejavu.model.Point
import dejavu.model.Round
import dejavu.model.Series
import dejavu.model.Track
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

/**
 * A made-up season with everything the export looks at: two maps, all kinds of rounds, an Operator, two teams of ours,
 * their opponents, a team we never meet and one that stops playing.
 *
 * Unlike in the real one, here we know what is true:
 *  - every team's Cypher traps their [home] site in three rounds of four, another site in the fourth, and none on an eco,
 *  - every team's Sova opens three attacks of four with a dart from their [home] site,
 *  - attacks that run into the traps win less often than others, by [TOLL],
 *  - which site they attack is a roll of the dice, but before every other attack Skye flashes from the site it goes to.
 */
object Season {
    const val US = "79"
    const val OUR_GC = "3429"
    const val STRANGER = "green"
    const val GONE = "gone"
    const val TOLL = 0.5

    private const val MATCHES = 120
    private const val DAYS_APART = 4

    /** What every player carries in the twelve rounds of a half: a pistol, two ecos, two half buys, and full buys. */
    private val LOADOUTS = listOf(800, 1_000, 3_000, 5_000, 5_000, 5_000, 1_000, 3_000, 5_000, 5_000, 5_000, 5_000)
    private val TEAMS = listOf(US, "red", OUR_GC, "blue", STRANGER, "white", GONE)

    /**
     * @param toll how much less often attackers win when they run into the traps, other than on ecos
     * @param seed another one is another season of the same league
     */
    fun film(toll: Double = TOLL, seed: Int = 0): Film = Film(List(MATCHES) { match(it, toll, Random(seed * MATCHES + it)) })

    /** The site of [map] that [team] prefers. */
    fun home(team: String, map: String): Int = TEAMS.indexOf(team) % Atlas[map].sites.size

    private fun match(n: Int, toll: Double, luck: Random): Series {
        val (host, guest) = when (n % 4) {
            0 -> US to if (n % 8 == 0 && n < MATCHES / 2) GONE else "red"
            1 -> STRANGER to "white"
            2 -> OUR_GC to "blue"
            else -> "red" to "blue"
        }
        val map = if (n / 4 % 2 == 0) "haven" else "bind"
        return World.series(n * DAYS_APART, List(24) { if (it < 12) round(it + 1, map, host, guest, toll, luck) else round(it + 1, map, guest, host, toll, luck) }, map, guest, host)
    }

    private fun round(number: Int, map: String, attack: String, defense: String, toll: Double, luck: Random): Round {
        val sheet = Atlas[map]
        val sites = sheet.sites.map { it.at }
        val spawn = sheet.callouts.first { it.label == "Attacker Spawn" }.at
        val loadout = LOADOUTS[(number - 1) % 12]
        val eco = loadout == 1_000
        val trapped = home(defense, map).let { if (luck.nextInt(4) == 0) (it + 1) % sites.size else it }
        val target = luck.nextInt(sites.size)
        val arrives = if (luck.nextInt(4) == 0) 50 else 10
        val chance = 0.5 + if (eco) 0.0 else if (target == trapped) -toll / 2 else toll / 2
        val casts = buildList {
            if (luck.nextInt(4) > 0) add(Cast(2, 4f, "recon-bolt", sites[home(attack, map)], Point(0f, 1f)))
            if (luck.nextBoolean()) add(Cast(4, 8f, "guiding-light", sites[target], null))
            add(Cast(1, 30f, "dark-cover", sites[target], null))
            if (!eco) repeat(2) { add(Cast(5, -10f, "trapwire", sites[trapped], null)) }
            if (luck.nextBoolean()) add(Cast(5, -5f, "spycam", sites[trapped], null))
            add(Cast(6, 30f, "dark-cover", sites[target], null))
        }
        val steps = List(10) { List(150 / STAYS + 1) { STEPS[luck.nextInt(STEPS.size)] } }
        fun near(center: Point, second: Int, slot: Int) = steps[slot][(second - Track.FIRST) / STAYS].let { Point(center.x + it.x, center.y + it.y) }
        return World.round(
            number = number, attack = attack, defense = defense, attackersWon = luck.nextDouble() < chance,
            players = World.players(attack, defense, loadout = loadout, attackers = listOf("cypher", "omen", "sova", "jett", "skye")),
            casts = casts, kills = listOf(Kill(20f, 3, 5 + luck.nextInt(5), "vandal"), Kill(60f, 8, luck.nextInt(5), "operator")),
            plant = Plant(55f, sites[target], luck.nextInt(5)),
            track = World.track(3, 8) { second, slot -> near(if (slot >= 5) sites[(home(defense, map) + slot) % sites.size] else if (second < arrives) spawn else sites[target], second, slot) },
        )
    }

    /** Steps of up to 12 m to anywhere, so that people leave a floor behind them. */
    private val STEPS = Random(1).let { r -> List(1_024) { (r.nextDouble() * 2 * PI to 1_200 * sqrt(r.nextDouble())).let { (angle, far) -> Point((far * cos(angle)).toFloat(), (far * sin(angle)).toFloat()) } } }

    /** Seconds in one place before the next step. */
    private const val STAYS = 6
}

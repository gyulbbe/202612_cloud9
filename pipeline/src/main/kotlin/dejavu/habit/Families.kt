package dejavu.habit

import dejavu.maps.Atlas
import dejavu.maps.Kit
import dejavu.model.Cast
import dejavu.model.Point
import dejavu.model.Round
import dejavu.model.Side
import dejavu.store.parMap

/** The barriers have dropped but nobody has made contact yet. */
const val SETUP_ENDS = 15f

/** Placed and thrown utility: "their Cypher trips A Main". One question per spot. */
class UtilitySpots(
    private val side: Side,
    private val from: Float,
    private val until: Float,
    override val id: String,
    override val title: String,
    private val radius: Float = Spots.RADIUS,
) : Family {
    /** The same question with a different idea of how close two uses must be to count as the same. */
    fun within(radius: Float) = UtilitySpots(side, from, until, id, title, radius)

    private class Use(val clip: Int, val slot: Int, val match: Int, val at: Point)

    /** Which spots were used in every round, together with the [spots] themselves. */
    class Trace(private val side: Side, val spots: Map<PoolKey, Spots>, private val used: Map<PoolKey, Map<Long, Long>>) {
        private val byAgent = spots.keys.groupBy { it.map to it.agent }

        /** The spots [slot] used in round [clip], as a bitmask. */
        fun used(key: PoolKey, clip: Int, slot: Int): Long = used.getValue(key)[clip * 10L + slot] ?: 0L

        /** Every spot that anybody on this side used in [round], which is number [clip] on film. */
        fun seen(clip: Int, round: Clip): List<Pair<PoolKey, Int>> = side.slots.flatMap { slot ->
            byAgent[round.game.map to round.round.players[slot].agent].orEmpty().flatMap { key ->
                val bits = used(key, clip, slot)
                spots.getValue(key).centers.indices.filter { bits ushr it and 1L == 1L }.map { key to it }
            }
        }
    }

    /** Learns the spots from the matches before [learnUntil] and then looks them up in all matches. */
    fun trace(film: Film, learnUntil: Int): Trace {
        // Keeps the order of the film. A key has a side in it, and the hash of an enum is another one in every run.
        val uses = LinkedHashMap<PoolKey, ArrayList<Use>>()
        film.clips.forEachIndexed { i, clip ->
            for (slot in side.slots) {
                val agent = clip.round.players[slot].agent
                for ((ability, casts) in placed(clip, slot)) {
                    val key = PoolKey(id, clip.game.map, side, agent, ability)
                    for (c in casts) uses.getOrPut(key) { ArrayList() } += Use(i, slot, clip.match, c.ahead(AHEAD))
                }
            }
        }
        val kept = uses.filterValues { u -> u.count { it.match < learnUntil } >= ENOUGH_USES }.toList()
        val spots = kept.parMap { (k, u) -> k to Spots.find(u.filter { it.match < learnUntil }.map { it.at }, radius) }
            .filter { it.second.centers.isNotEmpty() }.toMap()
        val used = kept.filter { it.first in spots }.associate { (k, u) ->
            val out = HashMap<Long, Long>()
            for (x in u) {
                val spot = spots.getValue(k).of(x.at)
                if (spot >= 0) out.merge(x.clip * 10L + x.slot, 1L shl spot) { a, b -> a or b }
            }
            k to out
        }
        return Trace(side, spots, used)
    }

    override fun pools(film: Film, learnUntil: Int): List<Pool> {
        val trace = trace(film, learnUntil)
        val byAgent = trace.spots.keys.groupBy { it.map to it.agent }
        val builders = trace.spots.keys.associateWith { PoolBuilder(it) }
        // Rounds in which the agent was there but did nothing are answers too: every question gets a "no".
        film.clips.forEachIndexed { i, clip ->
            for (slot in side.slots) {
                val player = clip.round.players[slot]
                for (key in byAgent[clip.game.map to player.agent].orEmpty()) {
                    builders.getValue(key).add(clip, player.id, trace.used(key, i, slot))
                }
            }
        }
        return builders.map { (key, b) -> b.build(trace.spots.getValue(key).centers.map { Habit(Atlas[key.map!!].label(it), it) }) }
    }

    /** What was really out when the window closed: utility that was picked up again does not count. */
    private fun placed(clip: Clip, slot: Int): Map<String, List<Cast>> =
        clip.round.casts.filter { it.slot == slot && it.time >= from && it.time < minOf(until, clip.round.end) && Kit.isPositional(it.ability) }
            .groupBy { it.ability }
            .mapValues { (ability, casts) ->
                val carries = Kit.ability(ability).carries
                if (carries == 0) casts else casts.takeLast(carries)
            }

    companion object {
        const val AHEAD = 150f
        const val ENOUGH_USES = 120
    }
}

/** A question whose answers are a fixed list: a site, a callout, a weapon, an agent. */
abstract class ChoiceFamily : Family {
    protected class Answer(val key: PoolKey, val who: String, val choice: Int)

    protected abstract fun answers(clip: Clip): List<Answer>
    protected abstract fun choices(key: PoolKey): List<Habit>

    override fun pools(film: Film, learnUntil: Int): List<Pool> {
        val builders = LinkedHashMap<PoolKey, PoolBuilder>()
        for (clip in film.clips) for (a in answers(clip)) {
            builders.getOrPut(a.key) { PoolBuilder(a.key) }.add(clip, a.who, if (a.choice < 0) 0L else 1L shl a.choice)
        }
        return builders.map { (k, b) -> b.build(choices(k)) }
    }

    protected fun siteChoices(map: String): List<Habit> = Atlas[map].sites.map { Habit(it.site, it.at) }
    protected fun calloutChoices(map: String): List<Habit> = Atlas[map].callouts.map { Habit(it.label, it.at) }
}

/** Which site the sentinel locks down: the site closest to most of their placed utility. */
class SetupSite : ChoiceFamily() {
    override val id = "setup-site"
    override val title = "Which site their sentinel sets up"
    override fun choices(key: PoolKey) = siteChoices(key.map!!)
    override fun answers(clip: Clip): List<Answer> = Side.DEFENSE.slots.mapNotNull { slot ->
        val p = clip.round.players[slot]
        if (p.agent !in Kit.SENTINELS) return@mapNotNull null
        val site = setupSite(clip, slot) ?: return@mapNotNull null
        Answer(PoolKey(id, clip.game.map, Side.DEFENSE, p.agent, null), p.id, site)
    }
}

/** The site a sentinel's utility guards this round, -1 when it is split, null when nothing was placed. */
fun setupSite(clip: Clip, slot: Int): Int? {
    val mine = Kit.SENTINELS[clip.round.players[slot].agent] ?: return null
    val sites = clip.round.casts.filter { it.slot == slot && it.time < SETUP_ENDS && it.ability in mine }
        .groupBy { it.ability }.flatMap { (a, c) -> c.takeLast(maxOf(1, Kit.ability(a).carries)) }
        .map { clip.sheet.nearestSite(it.at) }
    if (sites.isEmpty()) return null
    val (site, n) = sites.groupingBy { it }.eachCount().maxBy { it.value }
    return if (n >= 0.6 * sites.size) site else -1
}

/** Which site a defender stands closest to, [second] seconds into the round. */
class GuardedSite(private val second: Int) : ChoiceFamily() {
    override val id = "guards-$second"
    override val title = "Which site a defender guards ${at(second)}"
    override fun choices(key: PoolKey) = siteChoices(key.map!!)
    override fun answers(clip: Clip): List<Answer> = positions(clip, Side.DEFENSE, second) { slot, at ->
        Answer(PoolKey(id, clip.game.map, Side.DEFENSE, clip.round.players[slot].agent, null), clip.round.players[slot].id, clip.sheet.nearestSite(at))
    }
}

/** Where a player is, [second] seconds into the round. */
class PlayerPosition(private val side: Side, private val second: Int) : ChoiceFamily() {
    override val id = "${if (side == Side.ATTACK) "attack" else "defense"}-position-$second"
    override val title = "Where ${if (side == Side.ATTACK) "an attacker" else "a defender"} is ${at(second)}"
    override fun choices(key: PoolKey) = calloutChoices(key.map!!)
    override fun answers(clip: Clip): List<Answer> = positions(clip, side, second) { slot, at ->
        Answer(PoolKey(id, clip.game.map, side, clip.round.players[slot].agent, null), clip.round.players[slot].id, clip.sheet.nearestCallout(at))
    }
}

/** Where the player with the Operator is, [second] seconds into the round. */
class OperatorPosition(private val side: Side, private val second: Int) : ChoiceFamily() {
    override val id = "${if (side == Side.ATTACK) "attack" else "defense"}-operator-$second"
    override val title = "Where their Operator holds ${at(second)}"
    override fun choices(key: PoolKey) = calloutChoices(key.map!!)
    override fun answers(clip: Clip): List<Answer> = positions(clip, side, second) { slot, at ->
        if (!clip.round.track.holdsOperator(second, slot)) null
        else Answer(PoolKey(id, clip.game.map, side, null, null), clip.round.players[slot].id, clip.sheet.nearestCallout(at))
    }
}

/** Not "at 0:20": the clock players look at runs backward. */
private fun at(second: Int) = if (second == 0) "at the start" else "$second s in"

private inline fun <T> positions(clip: Clip, side: Side, second: Int, answer: (Int, Point) -> T?): List<T> {
    if (clip.round.end <= second) return emptyList()
    return side.slots.mapNotNull { slot ->
        if (!clip.round.track.isAlive(second, slot)) null else clip.round.track.at(second, slot)?.let { answer(slot, it) }
    }
}

/** Who buys the Operator once money is no object. */
class OperatorBuyer(private val side: Side) : ChoiceFamily() {
    override val id = "${if (side == Side.ATTACK) "attack" else "defense"}-operator-buyer"
    override val title = "Who holds the Operator on ${if (side == Side.ATTACK) "attack" else "defense"}"
    override fun choices(key: PoolKey) = listOf(Habit("Operator"))
    override fun answers(clip: Clip): List<Answer> {
        if (clip.round.loadout(side) < Round.FULL_BUY) return emptyList()
        return side.slots.map { slot ->
            val p = clip.round.players[slot]
            Answer(PoolKey(id, null, side, p.agent, null), p.id, if (clip.round.track.holdsOperator(0, slot)) 0 else -1)
        }
    }
}

/** What a player shoots with. */
class WeaponChoice(private val pistol: Boolean) : ChoiceFamily() {
    override val id = if (pistol) "pistol-weapon" else "full-buy-weapon"
    override val title = if (pistol) "What they buy in pistol rounds" else "Vandal, Phantom or something else"
    override fun choices(key: PoolKey) = WEAPONS.map { Habit(it) }
    override fun answers(clip: Clip): List<Answer> = Side.entries.flatMap { side ->
        val applies = if (pistol) clip.round.pistol else clip.round.loadout(side) >= Round.FULL_BUY
        if (!applies) return@flatMap emptyList()
        side.slots.map { slot ->
            val p = clip.round.players[slot]
            Answer(PoolKey(id, null, side, p.agent, null), p.id, WEAPONS.indexOfFirst { it in p.items })
        }
    }

    companion object {
        /** Best first, so that a player with a rifle and a sidearm counts as a rifle. */
        val WEAPONS = listOf(
            "vandal", "phantom", "operator", "outlaw", "marshal", "odin", "ares", "judge", "bucky", "spectre", "stinger",
            "bulldog", "guardian", "sheriff", "ghost", "bandit", "frenzy", "shorty", "classic",
        )
    }
}

/** Which agent a player picks on a map. One answer per map played. */
class AgentPick : Family {
    override val id = "agent"
    override val title = "Which agent a player picks"
    override fun pools(film: Film, learnUntil: Int): List<Pool> {
        // An agent that comes out later is "none of these" until the next time we learn.
        val agents = film.clips.filter { it.match < learnUntil }.flatMap { c -> c.round.players.map { it.agent } }.distinct().sorted()
        return film.clips.filter { it.round === it.game.rounds.first() }.groupBy { it.game.map }.map { (map, openings) ->
            val b = PoolBuilder(PoolKey(id, map, null, null, null))
            for (c in openings) for (p in c.round.players) b.add(c, p.id, agents.indexOf(p.agent).let { if (it < 0) 0L else 1L shl it })
            b.build(agents.map { Habit(it) })
        }
    }
}

/** Which site a team ends up attacking. */
class AttackedSite : ChoiceFamily() {
    override val id = "attacked-site"
    override val title = "Which site they attack"
    override fun choices(key: PoolKey) = siteChoices(key.map!!)
    override fun answers(clip: Clip): List<Answer> {
        val site = clip.round.plant?.let { clip.sheet.nearestSite(it.at) } ?: clip.hit?.site ?: return emptyList()
        return listOf(Answer(PoolKey(id, clip.game.map, Side.ATTACK, null, null), clip.round.attackers, site))
    }
}

/** How fast a team gets onto a site. */
class AttackPace : ChoiceFamily() {
    override val id = "attack-pace"
    override val title = "How fast they attack"
    override fun choices(key: PoolKey) = listOf("up to 25 s", "25–40 s", "40–60 s", "later").map { Habit(it) }
    override fun answers(clip: Clip): List<Answer> {
        val t = clip.hit?.time ?: return emptyList()
        val band = when { t < 25 -> 0; t < 40 -> 1; t < 60 -> 2; else -> 3 }
        return listOf(Answer(PoolKey(id, clip.game.map, Side.ATTACK, null, null), clip.round.attackers, band))
    }
}

/** Where on the site the spike goes down. */
class PlantSpot : Family {
    override val id = "plant-spot"
    override val title = "Where they plant on a site"
    override fun pools(film: Film, learnUntil: Int): List<Pool> {
        val plants = film.clips.mapNotNull { c -> c.round.plant?.let { p -> Triple(c, p, c.sheet.nearestSite(p.at)) } }
        return plants.groupBy { it.first.game.map to it.third }.mapNotNull { (k, all) ->
            val learn = all.filter { it.first.match < learnUntil }.map { it.second.at }
            if (learn.size < 200) return@mapNotNull null
            val spots = Spots.find(learn, radius = 200f, share = 0.03)
            val site = Atlas[k.first].sites[k.second].site
            val b = PoolBuilder(PoolKey(id, k.first, Side.ATTACK, null, site))
            for ((clip, plant, _) in all) {
                val s = spots.of(plant.at)
                b.add(clip, clip.round.players[plant.slot].id, if (s < 0) 0L else 1L shl s)
            }
            b.build(spots.centers.map { Habit("$site plant", it) })
        }
    }
}

/** Who dies first on a side. */
class FirstDeath(private val side: Side) : ChoiceFamily() {
    override val id = "${if (side == Side.ATTACK) "attack" else "defense"}-first-death"
    override val title = "Who dies first on ${if (side == Side.ATTACK) "attack" else "defense"}"
    override fun choices(key: PoolKey) = listOf(Habit("first death"))
    override fun answers(clip: Clip): List<Answer> {
        val first = clip.round.kills.filter { it.victim in side.slots }.minByOrNull { it.time } ?: return emptyList()
        return side.slots.map { slot ->
            val p = clip.round.players[slot]
            Answer(PoolKey(id, null, side, p.agent, null), p.id, if (slot == first.victim) 0 else -1)
        }
    }
}

/** Where the attackers wait after the plant. */
class AfterPlant : ChoiceFamily() {
    override val id = "after-plant"
    override val title = "Where they hold after the plant"
    override fun choices(key: PoolKey) = calloutChoices(key.map!!)
    override fun answers(clip: Clip): List<Answer> {
        val plant = clip.round.plant ?: return emptyList()
        val second = plant.time.toInt() + 8
        val site = clip.sheet.sites[clip.sheet.nearestSite(plant.at)].site
        return positions(clip, Side.ATTACK, second) { slot, at ->
            Answer(PoolKey(id, clip.game.map, Side.ATTACK, null, site), clip.round.players[slot].id, clip.sheet.nearestCallout(at))
        }
    }
}

/** Everything a scouting report might claim to know, from the comp screen to the post-plant. */
object Families {
    /** From the first second of the buy phase on. How long that is nobody knows: a timeout can make it five minutes. */
    private const val SETUP_BEGINS = Float.NEGATIVE_INFINITY

    val SETUP_DEFENSE = UtilitySpots(Side.DEFENSE, SETUP_BEGINS, SETUP_ENDS, "defense-setup", "Where defenders place setup utility")
    val SETUP_ATTACK = UtilitySpots(Side.ATTACK, SETUP_BEGINS, SETUP_ENDS, "attack-setup", "Where attackers use opening utility")
    val LATE_DEFENSE = UtilitySpots(Side.DEFENSE, SETUP_ENDS, 100f, "defense-late", "Where defenders use utility after 15 s")
    val LATE_ATTACK = UtilitySpots(Side.ATTACK, SETUP_ENDS, 100f, "attack-late", "Where attackers use utility after 15 s")

    val AGENTS = AgentPick()
    val PISTOLS = WeaponChoice(pistol = true)
    val SETUP_SITE = SetupSite()
    val GUARDS = GuardedSite(5)
    val PLANTS = PlantSpot()
    val OPERATOR_DEFENSE = OperatorBuyer(Side.DEFENSE)
    val OPERATOR_ATTACK = OperatorBuyer(Side.ATTACK)

    val ALL: List<Family> = listOf(
        AGENTS, PISTOLS, WeaponChoice(pistol = false),
        SETUP_DEFENSE, SETUP_SITE, SETUP_ATTACK, PLANTS,
        OPERATOR_DEFENSE, OPERATOR_ATTACK,
        GuardedSite(0), GUARDS, GuardedSite(10), GuardedSite(20), GuardedSite(30), GuardedSite(45),
        PlayerPosition(Side.DEFENSE, 0), PlayerPosition(Side.DEFENSE, 5), PlayerPosition(Side.DEFENSE, 10),
        PlayerPosition(Side.DEFENSE, 20), PlayerPosition(Side.DEFENSE, 30), PlayerPosition(Side.DEFENSE, 45),
        PlayerPosition(Side.ATTACK, 5), PlayerPosition(Side.ATTACK, 10), PlayerPosition(Side.ATTACK, 20),
        PlayerPosition(Side.ATTACK, 30), PlayerPosition(Side.ATTACK, 45),
        OperatorPosition(Side.DEFENSE, 5), OperatorPosition(Side.DEFENSE, 10), OperatorPosition(Side.DEFENSE, 20),
        OperatorPosition(Side.DEFENSE, 30),
        LATE_DEFENSE, LATE_ATTACK, AttackedSite(), AttackPace(), FirstDeath(Side.DEFENSE), FirstDeath(Side.ATTACK), AfterPlant(),
    )
}

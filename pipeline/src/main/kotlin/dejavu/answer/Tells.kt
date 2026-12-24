package dejavu.answer

import dejavu.engine.Scorecard
import dejavu.habit.Clip
import dejavu.habit.Families
import dejavu.habit.Film
import dejavu.habit.PoolKey
import dejavu.model.Point
import dejavu.model.Side
import kotlin.math.ln

/** The site a round was about: where the spike went down, or else where the attackers showed up in numbers. */
fun Clip.attackedSite(): Int? = round.plant?.let { sheet.nearestSite(it.at) } ?: hit?.site

/** What the league does after opening utility lands on one spot. */
class Tell(val key: PoolKey, val at: Point, val counts: IntArray, val base: DoubleArray, steadiness: Double) {
    val rounds: Int = counts.sum()

    /** Chance of each site once this spot was used, steadied towards what the league does on the map anyway. */
    val sites: DoubleArray = DoubleArray(base.size) { (counts[it] + steadiness * base[it]) / (rounds + steadiness) }

    /** How much the tell changes the picture, in bits. */
    val information: Double = sites.indices.sumOf { if (sites[it] <= 0) 0.0 else sites[it] * ln(sites[it] / base[it]) / ln(2.0) }
}

/**
 * Reads the attackers' opening utility: "when that recon lands on A Main, the round goes to A 61 % of the time".
 *
 * Learned from the whole league, because where a single team attacks does not repeat from match to match.
 */
class TellBook(private val film: Film, learnUntil: Int = film.matches.size, steadiness: Double = STEADINESS) {
    private val trace = Families.SETUP_ATTACK.trace(film, learnUntil)
    private val keysByAgent = trace.spots.keys.groupBy { it.map to it.agent }

    /** How often each site is attacked on a map, whatever was thrown. */
    val base: Map<String, DoubleArray>
    val tells: Map<Pair<PoolKey, Int>, Tell>

    init {
        val learned = film.clips.withIndex().filter { it.value.match < learnUntil && it.value.attackedSite() != null }
        base = learned.groupBy { it.value.game.map }.mapValues { (_, rounds) ->
            val n = rounds.first().value.sheet.sites.size
            DoubleArray(n) { s -> (rounds.count { it.value.attackedSite() == s } + 1.0) / (rounds.size + n) }
        }
        val counts = HashMap<Pair<PoolKey, Int>, IntArray>()
        for ((i, clip) in learned) for (seen in seen(i, clip)) {
            counts.getOrPut(seen) { IntArray(clip.sheet.sites.size) }[clip.attackedSite()!!]++
        }
        tells = counts.map { (k, n) -> k to Tell(k.first, trace.spots.getValue(k.first).centers[k.second], n, base.getValue(k.first.map!!), steadiness) }.toMap()
    }

    private fun seen(index: Int, clip: Clip): List<Pair<PoolKey, Int>> = Side.ATTACK.slots.flatMap { slot ->
        keysByAgent[clip.game.map to clip.round.players[slot].agent].orEmpty().flatMap { key ->
            val used = trace.used(key, index, slot)
            trace.spots.getValue(key).centers.indices.filter { used ushr it and 1L == 1L }.map { key to it }
        }
    }

    /** Reads one round: the most telling piece of utility that was used, or null when nothing told us anything. */
    fun read(index: Int): Tell? = seen(index, film.clips[index]).mapNotNull { tells[it] }.maxByOrNull { it.information }

    /** How much of the error of the plain site split disappears by reading the tells in [matches]. */
    fun grade(matches: IntRange): Pair<Scorecard, Scorecard> {
        val all = Scorecard()
        val strong = Scorecard()
        film.clips.forEachIndexed { i, clip ->
            if (clip.match !in matches) return@forEachIndexed
            val site = clip.attackedSite() ?: return@forEachIndexed
            val base = base[clip.game.map] ?: return@forEachIndexed
            val tell = read(i)
            for (s in base.indices) {
                val was = if (s == site) 1 else 0
                all.add(tell?.sites?.get(s) ?: base[s], base[s], was, 1)
                if (tell != null && tell.information >= TELLING) strong.add(tell.sites[s], base[s], was, 1)
            }
        }
        return all to strong
    }

    companion object {
        const val STEADINESS = 10.0

        /** Below this many bits a tell is not worth a coach's attention. */
        const val TELLING = 0.05
    }
}

package dejavu.habit

import dejavu.model.Point
import dejavu.model.Side

/**
 * The rounds of one match, seen as answers to the yes/no questions of a [Pool].
 *
 * Bit c of [rounds]`[i]` is set when habit c showed up in the i-th round this player (or team) took part in.
 * [numbers] says which rounds of the game those were, because not every question comes up in every round.
 */
class Line(val who: String, val match: Int, val rounds: LongArray, val numbers: IntArray, habits: Int) {
    /** In how many of the rounds each habit showed up. */
    val seen: IntArray = IntArray(habits).also { n ->
        for (round in rounds) {
            var bits = round
            while (bits != 0L) {
                n[bits.countTrailingZeroBits()]++
                bits = bits and (bits - 1)
            }
        }
    }

    fun shows(habit: Int, round: Int): Boolean = rounds[round] ushr habit and 1L == 1L
}

/**
 * A group of players who can fairly be compared: same map, same side, same agent.
 * The average of the pool is what "everyone does" and therefore not worth scouting.
 */
class Pool(val key: PoolKey, val habits: List<Habit>, val lines: List<Line>)

data class PoolKey(val family: String, val map: String?, val side: Side?, val agent: String?, val ability: String?)

/** One yes/no question. */
data class Habit(val label: String, val at: Point? = null)

/** A kind of tendency that a scouting report might contain. */
interface Family {
    val id: String

    /** The question in a coach's words. */
    val title: String

    /**
     * Collects the answers from all rounds.
     * @param learnUntil anything that has to be learned from data (such as where the spots are) uses matches before this one only
     */
    fun pools(film: Film, learnUntil: Int): List<Pool>
}

/** Collects one line per player and match while walking through the rounds in order. */
class PoolBuilder(private val key: PoolKey) {
    private class Draft { val answers = ArrayList<Long>(13); val numbers = ArrayList<Int>(13) }

    private val lines = LinkedHashMap<Pair<Int, String>, Draft>()

    /** @param answer bitmask of the habits that [who] showed in this round */
    fun add(clip: Clip, who: String, answer: Long) {
        val draft = lines.getOrPut(clip.match to who) { Draft() }
        draft.answers += answer
        draft.numbers += clip.round.number
    }

    fun build(habits: List<Habit>): Pool = Pool(
        key, habits,
        lines.map { (k, d) -> Line(k.second, k.first, d.answers.toLongArray(), d.numbers.toIntArray(), habits.size) }.sortedBy { it.match },
    )
}

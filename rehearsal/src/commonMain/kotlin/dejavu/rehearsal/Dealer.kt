package dejavu.rehearsal

import kotlin.math.abs
import kotlin.math.roundToInt
import kotlin.random.Random

/**
 * A round on film that could be rehearsed.
 *
 * @property habits which of the habits on the brief it shows
 * @property acts everything the five players used in it
 */
public class Card(public val habits: Set<Int>, public val acts: List<Act>)

/** What a hand of rounds is like. */
public class Hand(
    /** The rounds, in the order in which they are played. */
    public val cards: List<Int>,
    /** How many rounds too many or too few show a habit, added up over all habits. */
    public val misfit: Int,
    /** Share of everything on film that happens in one of these rounds too. */
    public val covers: Double,
)

/**
 * Picks the rounds of a rehearsal.
 *
 * Every habit has to show up about as often as we expect it in the match: a habit with 70% in four rounds of six. So it
 * also stays away now and then, as it will in the match. Of all hands that do this, it takes the one with the most
 * things to see.
 */
public object Dealer {
    /** Meters. The same ability from places this close to each other is the same thing to somebody who runs into it. */
    public const val ALIKE: Double = 5.0

    /** @param chances how likely each habit is in a round of the match */
    public fun deal(cards: List<Card>, chances: List<Double>, size: Int): Hand {
        require(size in 1..cards.size) { "cannot deal $size of ${cards.size} rounds" }
        val table = Table(cards, chances.map { (it * size).roundToInt() })
        // From a few places in the calendar, swap rounds for as long as that makes the hand better.
        val step = cards.size / size
        val best = (0 until step).map { offset -> table.improve(List(size) { offset + it * step }) }
            .minWith(compareBy({ it.misfit }, { -it.covered }, { it.cards.sorted().joinToString() }))
        return Hand(best.cards.sorted().shuffled(Random(size)), best.misfit, if (table.acts == 0) 1.0 else best.covered.toDouble() / table.acts)
    }

    private class Draft(val cards: List<Int>, val misfit: Int, val covered: Int) {
        fun isBetterThan(o: Draft) = misfit < o.misfit || misfit == o.misfit && covered > o.covered
    }

    /** Sets of rounds are bits: this is asked a hundred thousand times. */
    private class Table(private val all: List<Card>, private val wanted: List<Int>) {
        private val words = all.size / 32 + 1

        /** For everything that was used on film: the rounds in which the same thing happened. */
        private val seenIn: List<IntArray> = all.flatMap { it.acts }.map { act -> bits(all.indices.filter { i -> all[i].acts.any { it.isAlike(act) } }) }
        val acts: Int get() = seenIn.size

        fun improve(start: List<Int>): Draft {
            var best = draft(start)
            while (true) {
                var better = best
                for (i in best.cards.indices) for (new in all.indices) if (new !in best.cards) {
                    val swapped = draft(best.cards.toMutableList().also { it[i] = new })
                    if (swapped.isBetterThan(better)) better = swapped
                }
                if (better === best) return best
                best = better
            }
        }

        private fun draft(cards: List<Int>): Draft {
            val hand = bits(cards)
            val misfit = wanted.indices.sumOf { habit -> abs(cards.count { habit in all[it].habits } - wanted[habit]) }
            return Draft(cards, misfit, seenIn.count { rounds -> (0 until words).any { rounds[it] and hand[it] != 0 } })
        }

        private fun bits(cards: List<Int>) = IntArray(words).also { for (c in cards) it[c / 32] = it[c / 32] or (1 shl c % 32) }
    }
}

/** Whether somebody who runs into it would call it the same thing. */
public fun Act.isAlike(other: Act): Boolean = ability == other.ability && spot.isWithin(Dealer.ALIKE, other.spot)

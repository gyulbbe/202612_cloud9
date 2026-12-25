package dejavu.rehearsal

import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

class DealerTest {
    private fun act(ability: String, x: Int = 0) = Act(5.0, ability, Spot(x, 0))

    /** Twenty rounds. The habit is in the first [shown], and every round has something of its own. */
    private fun film(shown: Int) = List(20) { Card(if (it < shown) setOf(0) else emptySet(), listOf(act("orb-$it"))) }

    @Test
    fun aHabitShowsUpAsOftenAsInTheMatch() {
        for ((chance, times) in listOf(0.79 to 5, 0.73 to 4, 0.5 to 3, 0.3 to 2, 0.05 to 0)) {
            val hand = Dealer.deal(film(shown = 12), listOf(chance), 6)
            assertEquals(times, hand.cards.count { it < 12 }, "for a chance of $chance")
            assertEquals(0, hand.misfit)
        }
    }

    @Test
    fun saysSoWhenTheFilmDoesNotHaveEnough() {
        val hand = Dealer.deal(film(shown = 1), listOf(0.8), 6)
        assertEquals(4, hand.misfit)
        assertTrue(0 in hand.cards)
    }

    @Test
    fun ofAllHandsThatFitItTakesTheOneWithMostToSee() {
        // Rounds 10 to 19 repeat what is in the others.
        val cards = List(20) { Card(if (it % 2 == 0) setOf(0) else emptySet(), if (it < 10) List(3) { n -> act("a-$it-$n") } else listOf(act("a-0-0"))) }
        val hand = Dealer.deal(cards, listOf(0.5), 6)
        assertTrue(hand.cards.all { it < 10 }, "${hand.cards}")
        assertEquals(3, hand.cards.count { it % 2 == 0 })
    }

    @Test
    fun theSameThingFromTheSamePlaceIsSeenOnlyOnce() {
        // Two rounds with the same orb, one with an orb elsewhere, one with a wall: the first two are worth one card.
        val cards = listOf(act("orb", 0), act("orb", 400), act("orb", 2_000), act("wall", 0)).map { Card(emptySet(), listOf(it)) }
        val hand = Dealer.deal(cards, emptyList(), 3)
        assertTrue(2 in hand.cards && 3 in hand.cards, "${hand.cards}")
        assertEquals(1.0, hand.covers)
        assertTrue(act("orb", 0).isAlike(act("orb", 500)))
        assertTrue(!act("orb", 0).isAlike(act("orb", 501)))
        assertTrue(!act("orb", 0).isAlike(act("wall", 0)))
    }

    @Test
    fun theSameFilmGivesTheSameHandInAnOrderNobodyCanGuess() {
        val hand = Dealer.deal(film(shown = 12), listOf(0.7), 6)
        assertEquals(hand.cards, Dealer.deal(film(shown = 12), listOf(0.7), 6).cards)
        assertNotEquals(hand.cards.sorted(), hand.cards)
        assertEquals(6, hand.cards.distinct().size)
    }

    @Test
    fun anyFilmGivesAHandThatNoSingleSwapImproves() {
        val random = Random(7)
        repeat(60) { case ->
            val habits = random.nextInt(4)
            val cards = List(random.nextInt(12, 40)) { Card((0 until habits).filter { random.nextInt(3) > 0 }.toSet(), List(random.nextInt(6)) { act("a-${random.nextInt(4)}", random.nextInt(40) * 100) }) }
            val chances = List(habits) { random.nextDouble() }
            val hand = Dealer.deal(cards, chances, 6)
            assertEquals(6, hand.cards.distinct().size, "case $case")
            fun misfit(rounds: List<Int>) = chances.indices.sumOf { h -> kotlin.math.abs(rounds.count { h in cards[it].habits } - kotlin.math.round(chances[h] * 6).toInt()) }
            assertEquals(misfit(hand.cards), hand.misfit, "case $case")
            for (i in hand.cards.indices) for (new in cards.indices - hand.cards.toSet()) {
                assertTrue(misfit(hand.cards.toMutableList().also { it[i] = new }) >= hand.misfit, "case $case")
            }
            val all = cards.flatMap { it.acts }
            if (all.isNotEmpty()) assertEquals(all.count { a -> hand.cards.any { r -> cards[r].acts.any { it.isAlike(a) } } }.toDouble() / all.size, hand.covers, 1e-9)
        }
    }

    @Test
    fun cannotDealWhatIsNotThere() {
        assertFailsWith<IllegalArgumentException> { Dealer.deal(film(0).take(5), emptyList(), 6) }
        assertEquals(1.0, Dealer.deal(List(6) { Card(emptySet(), emptyList()) }, emptyList(), 6).covers)
    }
}

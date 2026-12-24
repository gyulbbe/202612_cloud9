package dejavu.model

import dejavu.World
import dejavu.engine.Money
import kotlin.test.Test
import kotlin.test.assertEquals

class RoundTest {
    private fun money(number: Int, perPlayer: Int) = World.round(number, players = World.players("red", "blue", loadout = perPlayer)).money(Side.DEFENSE)

    @Test
    fun aRoundIsNamedAfterWhatTheTeamCouldAfford() {
        assertEquals(listOf(Money.ECO, Money.HALF, Money.HALF, Money.FULL), listOf(1_999, 2_000, 3_599, 3_600).map { money(5, it) })
        assertEquals(listOf(Money.PISTOL, Money.PISTOL), listOf(1, 13).map { money(it, 800) })
    }
}

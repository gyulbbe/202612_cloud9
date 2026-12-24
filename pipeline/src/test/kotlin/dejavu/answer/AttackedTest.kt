package dejavu.answer

import dejavu.World
import dejavu.habit.Clip
import dejavu.maps.Atlas
import dejavu.model.Plant
import dejavu.model.Point
import kotlin.test.Test
import kotlin.test.assertEquals

class AttackedTest {
    private val sites = Atlas[World.MAP].sites.map { it.at }
    private val nowhere = Point(-30_000f, -30_000f)

    /** All five attackers stand at [where], and somebody may plant on site [planted] after 40 seconds. */
    private fun clip(where: Point, planted: Int? = null): Clip {
        val round = World.round(plant = planted?.let { Plant(40f, sites[it], 0) }, track = World.still { slot -> if (slot < 5) where else nowhere })
        val match = World.series(day = 0, rounds = listOf(round))
        return Clip(match, 0, match.games.single(), round)
    }

    private fun Clip.attacked() = attackedSite() to attackedAt()

    @Test
    fun aRoundIsAboutTheSiteTheyGotOnto() = assertEquals(1 to 0, clip(sites[1]).attacked())

    @Test
    fun thePlantDecidesWhenTheyShowedUpSomewhereElseFirst() = assertEquals(2 to 40, clip(sites[1], planted = 2).attacked())

    @Test
    fun aPlantAloneIsEnough() = assertEquals(2 to 40, clip(nowhere, planted = 2).attacked())

    @Test
    fun someRoundsNeverGetOntoASite() = assertEquals(null to null, clip(nowhere).attacked())
}

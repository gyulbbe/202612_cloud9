package dejavu.rehearse

import dejavu.maps.Atlas
import dejavu.rehearsal.Callouts
import dejavu.rehearsal.Floor
import dejavu.rehearsal.Place
import dejavu.rehearsal.defense
import dejavu.rounds.WRITTEN
import kotlin.test.Test
import kotlin.test.assertEquals

class ByHandTest {
    private fun calloutsOf(map: String, floor: Floor? = null) = Callouts(Atlas[map].callouts.map { Place(it.label, it.at.spot) }, floor)

    /** The same check as in IntelliJ, for whoever writes a round without it. */
    @Test
    fun everyRoundInTheFolderCanBePlayed() {
        assertEquals(emptyList(), WRITTEN.flatMap { calloutsOf(it.map).flaws(it) })
        assertEquals(WRITTEN.size, WRITTEN.map { it.map to it.side }.distinct().size, "the website shows one for each side of a map")
    }

    @Test
    fun saysWhereToLook() {
        val round = defense("haven") {
            seat("sova") { start("A Site") }
            seat("viper") {
                start("C Link")
                walk("1:35", "C Garage")
                use("1:33", "snake-bite")
                walk("1:20", "C Garages")
            }
        }
        assertEquals(listOf("haven, defense, viper, line 4: Nobody knows a place called \"C Garages\" on this map. Did you mean \"C Garage\"?"), calloutsOf("haven").flaws(round))
    }
}

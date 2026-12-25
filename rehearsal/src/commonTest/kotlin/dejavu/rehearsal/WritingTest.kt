package dejavu.rehearsal

import dejavu.rehearsal.Script.Line
import dejavu.rehearsal.Script.Part
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull

class WritingTest {
    @Test
    fun aRoundReadsLikeTheClockOnTheVod() {
        val round = defense("haven") {
            seat("viper") {
                setUp("toxic-screen", "B Site")
                start("C Link")
                walk("1:33", "C Garage")
                use("1:18", "snake-bite")
            }
            seat("sova") {
                start("A Site")
                use("1:36", "recon-bolt", "A Link")
            }
        }
        val viper = Part("viper", listOf(Line(null, "B Site", "toxic-screen"), Line(null, "C Link", null), Line(7.0, "C Garage", null), Line(22.0, null, "snake-bite")))
        val sova = Part("sova", listOf(Line(null, "A Site", null), Line(4.0, "A Link", "recon-bolt")))
        assertEquals(Script("haven", "defense", listOf(viper, sova)), round)
        assertEquals("attack", attack("haven") {}.side)
    }

    @Test
    fun theClockRunsBackwardFrom140() {
        assertEquals(listOf(0.0, 40.0, 41.0, 100.0), listOf("1:40", "1:00", "0:59", "0:00").map(Clock::second))
        assertEquals(listOf("1:40", "1:00", "0:59", "0:00"), listOf(0.0, 40.0, 41.9, 100.0).map(Clock::at))
        for (never in listOf("1:41", "2:00", "1:75", "7", "", "1:3", " 1:33")) assertNull(Clock.second(never), never)
    }

    @Test
    fun nobodyCanWriteATimeThatDoesNotExist() {
        val error = assertFailsWith<IllegalArgumentException> { defense("haven") { seat("viper") { walk("1:75", "C Garage") } } }
        assertEquals("The clock never shows \"1:75\". A round starts at 1:40.", error.message)
    }
}

package dejavu.rehearsal

import dejavu.rehearsal.Script.Line
import dejavu.rehearsal.Script.Part
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ScriptTest {
    private val viper = Part("Viper", listOf(Line(null, "C Site", "Toxic Screen"), Line(null, "A Site", null), Line(7.5, "B Site", null), Line(20.0, null, "Snake Bite")))
    private val script = Script("Square", "defense", listOf(viper, Part("sova", listOf(Line(null, "D Site", null)))))
    private val casting = Casting(Square.places)

    private fun flaws(vararg lines: Line) = casting.flaws(Part("viper", lines.toList()))

    @Test
    fun fitsIntoAnAddressAndComesBack() {
        val text = script.text
        assertEquals("square.defense~viper_.c-site.toxic-screen_.a-site_75.b-site_200..snake-bite~sova_.d-site", text)
        assertTrue(text.all { it.isLetterOrDigit() || it in "-._~" }, "nothing in it has to be escaped")
        assertEquals(text, assertNotNull(Script.of(text)).text)
        assertEquals("square.defense~sova_.d-site", script.only("sova").text)
        assertEquals("square.defense~kay-o_.d-site", Script("square", "defense", listOf(Part("KAY/O", listOf(Line(null, "D Site", null))))).only("kay/o").text)
    }

    @Test
    fun nobodyPlaysHalfAnAddress() {
        for (broken in listOf("", "square", "square.defense", "square.up~viper_.a-site", ".defense~viper", "square.defense~", "square.defense~viper_soon.a-site", "square.defense~viper_7", "square.defense~viper_7.a.b.c")) {
            assertNull(Script.of(broken), broken)
        }
    }

    @Test
    fun everyNameGetsItsPlace() {
        val seat = assertNotNull(casting.seat(viper))
        assertEquals(listOf(Use(0.0, Place("C Site", Square.C), "toxic-screen")), seat.setUp)
        assertEquals(Place("A Site", Square.A), seat.start)
        val (walk, molly) = seat.orders
        assertIs<Move>(walk)
        assertEquals(7.5, walk.at)
        assertEquals(30.0, walk.way.meters)
        assertEquals(listOf(0.0, 42.4), seat.before.map { (it.meters * 10).toInt() / 10.0 })
        val home = Casting(Square.places + Place("Attacker Spawn", Square.D) + Place("Defender Spawn", Square.B))
        assertEquals(listOf(Square.B, Square.D), listOf("defense", "attack").map { home.seat(viper, it)?.before?.first()?.corners?.first() })
        // They use it wherever the last order has led them.
        assertEquals(Use(20.0, Place("B Site", Square.B), "snake-bite"), molly)
        assertEquals(emptyList(), casting.flaws(viper))
    }

    @Test
    fun whoeverHasNoPlaceToWaitStaysAtTheirLastSetup() {
        assertEquals("C Site", casting.seat(Part("viper", listOf(Line(null, "A Site", "poison-cloud"), Line(null, "C Site", "toxic-screen"))))?.start?.name)
        assertEquals("A Site", casting.seat(Part("viper", listOf(Line(null, "A Site", null), Line(null, "C Site", "toxic-screen"))))?.start?.name)
        assertEquals("A Site", casting.seat(Part("viper", listOf(Line(null, "A Site", null), Line(null, null, "toxic-screen"))))?.setUp?.single()?.place?.name)
    }

    @Test
    fun saysWhichLineAPersonCannotDo() {
        val (flaw) = flaws(Line(null, "A Site", null), Line(3.0, "B Site", null), Line(5.0, "C Site", null))
        assertEquals(1, flaw.line)
        assertEquals("Too far: 30 meters in 2 seconds. A person needs about 7.", flaw.problem.words)
        val many = flaws(*Array(5) { Line(null, "A Site", "poison-cloud") }, Line(null, "A Site", null)).single()
        assertEquals(4, many.line)
        assertIs<Problem.TooMany>(many.problem)
    }

    @Test
    fun aWallMakesAWalkLonger() {
        // From A to D there is a wall across the square. The only way around it is at the far side.
        val floor = Floor.of("M-200 -200 l3600 0 0 3600 -3600 0 0 -1800 3000 0 0 -200 -3000 0z")
        val lines = Part("viper", listOf(Line(null, "A Site", null), Line(2.0, "D Site", null), Line(10.0, null, "snake-bite")))
        assertEquals(emptyList(), casting.flaws(lines))
        val (flaw) = Casting(Square.places, floor).flaws(lines)
        assertEquals(1, flaw.line)
        assertIs<Problem.TooFar>(flaw.problem)
    }

    @Test
    fun knowsWhatANameWasMeantToBe() {
        val flaws = flaws(Line(null, "A Stie", null), Line(4.0, "Heaven", null), Line(8.0, null, "Snake Bites"), Line(9.0, null, "Phoenix"))
        assertEquals(listOf(0, 1, 2, 3), flaws.map { it.line })
        assertEquals(
            listOf(
                "Nobody knows a place called \"A Stie\" on this map. Did you mean \"A Site\"?",
                "Nobody knows a place called \"Heaven\" on this map.",
                "The voice has no words for \"Snake Bites\". Did you mean \"snake-bite\"?",
                "The voice has no words for \"Phoenix\".",
            ),
            flaws.map { it.problem.words },
        )
        assertNull(casting.seat(Part("viper", listOf(Line(null, "A Stie", null)))))
        val maps = listOf("haven", "icebox")
        assertEquals("Nobody knows a map called \"Heaven\". Did you mean \"haven\"?", Script("Heaven", "defense", emptyList()).noSuchMap(maps)?.words)
        assertNull(Script("Icebox", "defense", emptyList()).noSuchMap(maps))
    }

    @Test
    fun somebodyHasToStandSomewhere() {
        val (flaw) = flaws(Line(3.0, "A Site", null))
        assertEquals("Say where they wait for the round to start.", flaw.problem.words)
        assertEquals(0, flaw.line)
        assertEquals(Problem.Nowhere, casting.flaws(Part("viper", emptyList())).single().problem)
    }
}

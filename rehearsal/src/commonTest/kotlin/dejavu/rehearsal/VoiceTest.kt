package dejavu.rehearsal

import dejavu.rehearsal.Square.A
import dejavu.rehearsal.Square.B
import dejavu.rehearsal.Square.C
import dejavu.rehearsal.Square.D
import kotlin.math.roundToInt
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class VoiceTest {
    private val voice = Voice(
        mapOf(
            "walk/b-site" to 1.0, "walk/c-site" to 1.0, "towards/a-long" to 1.2, "use/snake-bite" to 0.8, "use/poison-cloud" to 0.9, "from/a-site" to 0.7, "from/b-site" to 0.7,
            "wait/a-site" to 1.1, "count/three" to 0.4, "count/two" to 0.4, "count/one" to 0.4, "count/now" to 0.3, "say/when-it-starts" to 1.0, "say/now-play-freely" to 1.5,
        ),
    )

    private fun List<Cue>.text() = map { it.phrase to (it.from * 100).roundToInt() / 100.0 }

    @Test
    fun aWalkIsSaidRightBeforeItBegins() {
        val cue = voice.script(listOf(move(8.0, A, B))).single()
        assertEquals("walk/b-site", cue.phrase)
        assertEquals(7.0, cue.from)
        assertEquals(8.0, cue.until)
        assertEquals("towards/a-long", voice.script(listOf(move(8.0, A, Spot(500, 0), towards = "A Long"))).single().phrase)
    }

    @Test
    fun nowIsSaidAtTheVerySecond() {
        assertEquals(
            listOf("use/snake-bite" to 18.08, "count/three" to 19.0, "count/two" to 20.0, "count/one" to 21.0, "count/now" to 22.0),
            voice.script(listOf(use(22.0, "snake-bite", A))).text(),
        )
    }

    @Test
    fun theCountdownGetsShorterWhenTimeIsShort() {
        // The walk is said until second 10. Then there are 2.5 seconds left, enough for the name and "one".
        assertEquals(
            listOf("walk/b-site" to 9.0, "use/snake-bite" to 10.58, "count/one" to 11.5, "count/now" to 12.5),
            voice.script(listOf(move(10.0, A, B), use(12.5, "snake-bite", B))).text(),
        )
        assertEquals(
            listOf("walk/b-site", "use/snake-bite", "count/now"),
            voice.script(listOf(move(10.0, A, B), use(11.1, "snake-bite", B))).map { it.phrase },
        )
    }

    @Test
    fun saysWhenEveryOrderBegins() {
        assertEquals(listOf(9.0, 10.58), voice.begins(listOf(move(10.0, A, B), use(12.5, "snake-bite", B))).map { (it * 100).roundToInt() / 100.0 })
        assertEquals(listOf(0.0, 0.0, 8.0), voice.begins(listOf(move(0.0, A, B), use(0.5, "snake-bite", A), move(9.0, B, C))), "the first two they know before the round")
        assertEquals(emptyList(), voice.begins(emptyList()))
    }

    @Test
    fun whatComesTooEarlyIsToldBeforeTheRound() {
        val seat = seat(A, move(0.0, A, B), use(0.5, "snake-bite", A), move(9.0, B, C), setUp = listOf(use(0.0, "poison-cloud", A), use(0.0, "snake-bite", B)))
        assertEquals(
            listOf("from/a-site", "use/poison-cloud", "from/b-site", "use/snake-bite", "wait/a-site", "say/when-it-starts", "walk/b-site", "use/snake-bite"),
            voice.setUp(seat).map { it.phrase },
        )
        assertEquals(listOf("count/now" to 0.5, "walk/c-site" to 8.0, "say/now-play-freely" to 30.0), voice.round(seat).text())
    }

    @Test
    fun theSetUpLeavesTimeToWalkAndToUseThings() {
        val cues = voice.setUp(seat(A, setUp = listOf(use(0.0, "poison-cloud", A), use(0.0, "snake-bite", B))))
        val (first, second) = cues.filter { it.phrase.startsWith("use/") }
        assertTrue(cues[2].from - first.until >= Stride.seconds(0.0) + Voice.HANDS)
        assertTrue(cues[4].from - second.until >= Stride.seconds(30.0) + Voice.HANDS, "30 meters have to be walked")
        assertEquals("wait/a-site", cues.last().phrase)
    }

    @Test
    fun itWaitsUntilTheyHaveWalkedAroundTheWalls() {
        val things = listOf(use(0.0, "poison-cloud", A), use(0.0, "snake-bite", B))
        val ways = listOf(Way(listOf(D, A)), Way(listOf(A, D, C, B)), Way(listOf(B, A)))
        val (straight, around) = listOf(seat(A, setUp = things), Seat("viper", things, Square.place(A), emptyList(), before = ways))
        val (soon, late) = listOf(straight, around).map { voice.setUp(it).map(Cue::from) }
        assertEquals(soon[2] + 30.0 / Stride.metersPerSecond, late[2], 1e-9, "from where the team comes in, it is 30 meters to the first thing")
        assertEquals(soon[4] + 90.0 / Stride.metersPerSecond, late[4], 1e-9, "and around the wall it is 60 meters more to the second one")
        // At last they are sent to their start, 30 meters away.
        assertEquals(voice.setUp(around).last().until + Stride.seconds(30.0), voice.settled(around), 1e-9)
    }

    @Test
    fun whoeverIsThereAlreadyListensToTheEnd() {
        val seat = seat(A, move(0.0, A, B))
        assertEquals(voice.setUp(seat).last().until, voice.settled(seat))
        assertTrue(voice.settled(seat) < Voice.BUY_PHASE - Voice.LEAD)
    }

    @Test
    fun countsDownToTheRoundForWhoeverStartsItEarly() {
        val seat = seat(A, move(9.0, A, B))
        assertEquals(listOf("walk/b-site" to 8.0, "say/now-play-freely" to 30.0), voice.round(seat).text())
        assertEquals(
            listOf("count/three" to 2.0, "count/two" to 3.0, "count/one" to 4.0, "walk/b-site" to 13.0, "say/now-play-freely" to 35.0),
            voice.round(seat, lead = Voice.LEAD).text(),
        )
        assertEquals(listOf("count/two" to 0.0, "count/one" to 1.0), voice.round(seat, lead = 2.0).text().take(2), "there is no time for three")
    }

    @Test
    fun nobodyTalksOverTheLastOrder() {
        val cues = voice.round(seat(A, use(30.0, "snake-bite", A)))
        assertEquals("say/now-play-freely", cues.last().phrase)
        assertTrue(cues.last().from > cues[cues.size - 2].until)
    }

    @Test
    fun whatNobodyHasRecordedGetsAGuessOnTheSafeSide() {
        val recorded = Voice()
        val guessed = Voice(emptyMap())
        for (phrase in listOf("walk/a-main", "towards/defender-spawn", "from/b-site", "wait/mid-window", "use/snake-bite") + Voice.COUNTDOWN + Voice.NOW + Voice.AT_THE_START + Voice.FREE) {
            assertTrue(recorded.isRecorded(phrase), phrase)
            assertTrue(recorded.seconds(phrase) <= guessed.seconds(phrase), phrase)
        }
        assertTrue(!recorded.isRecorded("walk/the-moon"))
        assertTrue(guessed.seconds("walk/a-main") < guessed.seconds("walk/defender-spawn"))
        assertEquals("walk/mid-wood-doors", Voice.move(Move(1.0, Place("Mid Wood Doors", A), Way(listOf(A)))))
        assertEquals("use/frag-ment", Voice.use("frag/ment"))
    }
}

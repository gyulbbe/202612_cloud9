package dejavu.feed

import dejavu.model.Plant
import dejavu.model.Point
import dejavu.model.Round
import dejavu.model.Side
import dejavu.model.WinType
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** The feed is a log in which officials cross things out. What was crossed out must not reach a coach. */
class SeriesReaderTest {
    private val json = SelectiveJson(SeriesReader.KEYS, SeriesReader.DICTIONARIES)

    private fun reader(script: Script, aims: Map<String, Aim> = emptyMap()) =
        SeriesReader("s1", aims).also { r -> script.lines.forEach { r.accept(json.parse(it.toByteArray())) } }

    private fun rounds(script: Script, aims: Map<String, Aim> = emptyMap()): List<Round> =
        reader(script, aims).finish("Test Cup", 0L)!!.games.single().rounds

    @Test
    fun readsARound() {
        val round = rounds(Script().startGame().round(1, at = 0) { t -> cast(t + 12, "blue-0", "trapwire", 700); kill(t + 40, "red-1", "blue-3") }).single()
        assertEquals(1, round.number)
        assertEquals("red" to "blue", round.attackers to round.defenders)
        assertTrue(round.attackersWon)
        assertEquals(WinType.ELIMINATION, round.winType)
        assertEquals(90f, round.end)
        assertEquals(listOf("red-0", "red-4", "blue-0"), listOf(0, 4, 5).map { round.players[it].id })
        assertEquals(listOf("vandal"), round.players[0].items, "an empty slot in the inventory is not a weapon")
        assertEquals(20_000, round.loadout(Side.ATTACK))
        val cast = round.casts.single()
        assertEquals(5, cast.slot)
        assertEquals(12f, cast.time)
        assertEquals(Point(700f, 5f), cast.at)
        assertNull(cast.aim)
        assertEquals("vandal", round.kills.single().weapon)
        assertTrue(round.track.isAlive(39, 8))
        assertTrue(!round.track.isAlive(41, 8))
        assertEquals(4, Side.DEFENSE.slots.count { round.track.isAlive(60, it) })
    }

    @Test
    fun anUndoneCastNeverHappened() {
        val round = rounds(Script().startGame().round(1, at = 0) { t ->
            cast(t + 1, "blue-0", "trapwire", 100)
            cast(t + 2, "blue-0", "trapwire", 200)
            cast(t + 3, "blue-0", "trapwire", 0, undo = true)
        }).single()
        assertEquals(listOf(100f), round.casts.map { it.at.x }, "the last one is taken back first")
    }

    @Test
    fun anUndoneKillBringsThePlayerBack() {
        val round = rounds(Script().startGame().round(1, at = 0) { t ->
            kill(t + 20, "red-1", "blue-3")
            kill(t + 21, "red-1", "blue-3", undo = true)
        }).single()
        assertEquals(0, round.kills.size)
        assertTrue(round.track.isAlive(60, 8))
    }

    @Test
    fun aRevivedPlayerIsBackButTheKillCounts() {
        val round = rounds(Script().startGame().round(1, at = 0) { t ->
            kill(t + 20, "red-1", "blue-3")
            revive(t + 30, "blue-3", by = "blue-2")
            kill(t + 40, "red-1", "blue-4")
            revive(t + 42, "blue-4", by = "blue-4")
        }).single()
        assertEquals(listOf(8, 9), round.kills.map { it.victim })
        assertEquals(listOf(true, false, true), listOf(19, 25, 31).map { round.track.isAlive(it, 8) })
        assertEquals(listOf(false, true), listOf(41, 43).map { round.track.isAlive(it, 9) })
    }

    @Test
    fun knowsWhoPlantedWhereAndHowItEnded() {
        val rounds = rounds(
            Script().startGame()
                .round(1, at = 0, how = "bombExploded") { t -> plant(t + 40, "red-2", 640) }
                .round(2, at = 200, redWon = false, how = "timeExpired") { t -> plant(t + 40, "red-2", 640); plant(t + 41, "red-2", 640, undo = true) }
                .round(3, at = 400, redWon = false, how = "bombDefused") { t -> plant(t + 50, "red-0", 20) },
        )
        assertEquals(listOf(Plant(40f, Point(640f, 5f), 2), null, Plant(50f, Point(20f, 5f), 0)), rounds.map { it.plant })
        assertEquals(listOf(WinType.EXPLOSION, WinType.TIME, WinType.DEFUSE), rounds.map { it.winType })
    }

    @Test
    fun theClockStartsWhenTheBarriersDropForGood() {
        val round = rounds(Script().startGame().round(1, at = 0) { t -> barriers(t + 5, 1, undo = true); barriers(t + 8, 1); cast(t + 13, "blue-0", "trapwire", 100) }).single()
        assertEquals(5f, round.casts.single().time)
        assertEquals(82f, round.end)
    }

    @Test
    fun aRoundIsOverOnceItIsWon() {
        val round = rounds(Script().startGame().round(1, at = 0) { t ->
            cast(t + 30, "red-1", "recon-bolt", 100)
            kill(t + 40, "red-1", "blue-3")
            win(t + 40, 1)
            cast(t + 42, "red-1", "shock-bolt", 700)
            kill(t + 44, "red-1", "red-2")
        }).single()
        assertEquals(40f, round.end)
        assertEquals(listOf("recon-bolt") to 1, round.casts.map { it.ability } to round.kills.size, "nobody defends against what comes after")
    }

    @Test
    fun aWinThatIsTakenBackEndsNothing() {
        val round = rounds(Script().startGame().round(1, at = 0) { t -> win(t + 40, 1); win(t + 40, 1, undo = true); win(t + 70, 1) }).single()
        assertEquals(70f, round.end)
    }

    @Test
    fun aReplayedRoundCountsOnce() {
        val script = Script().startGame().round(1, at = 0)
            .round(2, at = 200) { t -> cast(t + 5, "blue-0", "trapwire", 111) }
            .undoRound(2, at = 330)
            .round(2, at = 400, redWon = false) { t -> cast(t + 5, "blue-0", "trapwire", 222) }
        val reader = reader(script)
        val rounds = reader.finish("Test Cup", 0L)!!.games.single().rounds
        assertEquals(listOf(1, 2), rounds.map { it.number })
        assertEquals(222f, rounds[1].casts.single().at.x)
        assertTrue(!rounds[1].attackersWon)
        assertEquals(1, reader.quality.undoneRounds)
    }

    @Test
    fun aMapThatIsStartedOverCountsOnce() {
        val script = Script().startGame().round(1, at = 0).round(2, at = 200).startGame(undo = true).startGame().round(1, at = 400, redWon = false)
        val again = rounds(script).single()
        assertEquals(1, again.number)
        assertTrue(!again.attackersWon)
    }

    @Test
    fun aRoundWithoutAnEndIsLeftOut() {
        val script = Script().startGame().round(1, at = 0).round(2, at = 200)
        script.lines.removeLast()
        val reader = reader(script)
        assertEquals(listOf(1), reader.finish("Test Cup", 0L)!!.games.single().rounds.map { it.number })
        assertEquals(1, reader.quality.incompleteRounds)
    }

    @Test
    fun aSeriesMarkedInvalidIsNotUsed() {
        assertNull(reader(Script(valid = false).startGame().round(1, at = 0)).finish("Test Cup", 0L))
    }

    @Test
    fun theSupplementSaysWhereThePlayerStoodAndLooked() {
        val aims = mapOf("c1" to Aim(Point(900f, 0f), Point(0f, 1f)))
        val cast = rounds(Script().startGame().round(1, at = 0) { t -> cast(t + 2, "blue-0", "trapwire", 100, id = "c1") }, aims).single().casts.single()
        assertEquals(Point(900f, 0f), cast.at)
        assertEquals(Point(900f, 150f), cast.ahead(150f))
    }

    @Test
    fun followsTheOperatorFromHandToHand() {
        val track = rounds(Script().startGame().round(1, at = 0) { t ->
            item(t + 10, "blue-1", "operator", up = true)
            item(t + 20, "blue-1", "operator", up = false)
            item(t + 22, "blue-2", "operator", up = true)
        }).single().track
        assertEquals(listOf(false, true, false), listOf(9, 15, 21).map { track.holdsOperator(it, 6) })
        assertEquals(listOf(false, true), listOf(21, 50).map { track.holdsOperator(it, 7) })
    }

    @Test
    fun fillsTheSecondsBetweenTwoSightings() {
        val script = Script().startGame().round(1, at = 0)
        // Sightings at 1..10 s move 100 units per second; drop the one at 5 s.
        script.lines.removeAt(script.lines.indexOfFirst { "\"x\":505" in it })
        assertEquals(500f + 5, rounds(script).single().track.at(5, 5)!!.x)
    }
}

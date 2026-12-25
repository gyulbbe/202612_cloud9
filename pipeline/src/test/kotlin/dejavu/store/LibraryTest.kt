package dejavu.store

import com.github.luben.zstd.Zstd
import dejavu.feed.Script
import dejavu.habit.Film
import dejavu.habit.setupSite
import dejavu.maps.Atlas
import kotlin.io.path.createDirectories
import kotlin.io.path.createTempDirectory
import kotlin.io.path.writeBytes
import kotlin.io.path.writeText
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

/** From a compressed feed on disk to a question a coach would ask, without a byte of real match data. */
class LibraryTest {
    @Test
    fun aMissingRoundCacheSaysHowToFillIt() {
        val root = createTempDirectory("dejavu")
        val library = emptyLibrary(root)

        val error = assertFailsWith<IllegalStateException> { library.load() }

        assertEquals("No cached rounds in ${root.resolve("data-cache/rounds")}; run `extract` to fill it.", error.message)
        root.toFile().deleteRecursively()
    }

    @Test
    fun anEmptyRoundCacheSaysHowToFillIt() {
        val root = createTempDirectory("dejavu")
        val library = emptyLibrary(root)
        root.resolve("data-cache/rounds").createDirectories()

        val error = assertFailsWith<IllegalStateException> { library.load() }

        assertEquals("No cached rounds in ${root.resolve("data-cache/rounds")}; run `extract` to fill it.", error.message)
        root.toFile().deleteRecursively()
    }

    @Test
    fun aFeedSurvivesTheWayThroughTheCache() {
        val root = createTempDirectory("dejavu")
        val data = root.resolve("data")
        data.resolve("val/feeds").createDirectories()
        data.resolve("val/series.csv").writeText("series_id,event,scheduled_start,file,ability_supplement\n7,\"Cup, final\",2026-01-01T00:00:00Z,val/feeds/7.jsonl.zst,val/feeds/7.aims.jsonl.zst\n")
        val c = Atlas["haven"].sites[2].at
        val script = Script().startGame()
        for (n in 1..13) script.round(n, at = n * 200) { t -> cast(t + 3, "blue-0", "trapwire", 1, id = "c$n") }
        data.resolve("val/feeds/7.jsonl.zst").writeBytes(Zstd.compress(script.lines.joinToString("\n").toByteArray()))
        data.resolve("val/feeds/7.aims.jsonl.zst").writeBytes(
            Zstd.compress((1..13).joinToString("\n") { """{"grid_event_id":"c$it","quality":"ok","interpolated":{"position":{"x":${c.x},"y":${c.y}},"view":{"x":0.6,"y":0.8,"z":0.1}}}""" }.toByteArray()),
        )

        val library = Library(Places(root, data))
        val quality = library.rebuild()
        val film = Film(library.load())

        assertEquals(13, quality.casts)
        assertEquals(0, quality.castsWithoutAim)
        assertEquals("Cup, final", film.matches.single().event)
        assertEquals((1..13).toList(), film.clips.map { it.round.number })
        assertEquals(setOf(2), film.clips.map { setupSite(it, 5) }.toSet(), "their Cypher is on C every round")
        assertEquals(0.6f, film.clips[0].round.casts.single().aim!!.x, 1e-3f)
        assertEquals(6.05f, film.clips[0].round.track.at(6, 5)!!.x / 100, 0.02f)
        root.toFile().deleteRecursively()
    }

    @Test
    fun readsQuotedCsvFields() {
        assertEquals(listOf("a", "b, c", "say \"hi\"", ""), splitCsv("a,\"b, c\",\"say \"\"hi\"\"\","))
    }

    private fun emptyLibrary(root: java.nio.file.Path): Library {
        val data = root.resolve("data")
        data.resolve("val").createDirectories()
        data.resolve("val/series.csv").writeText("series_id,event,scheduled_start,file,ability_supplement\n")
        return Library(Places(root, data))
    }
}

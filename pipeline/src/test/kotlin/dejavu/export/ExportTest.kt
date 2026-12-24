package dejavu.export

import dejavu.Season
import java.nio.file.Files
import kotlin.io.path.createDirectories
import kotlin.io.path.createTempDirectory
import kotlin.io.path.invariantSeparatorsPathString
import kotlin.io.path.readText
import kotlin.io.path.writeText
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** The whole way from film to the files that the app reads. */
class ExportTest {
    private fun Map<String, String>.names(kind: String): Set<String> = keys.filter { it.startsWith("data/$kind/") }.map { it.split('/', '.')[2] }.toSet()

    /** Briefs are made by many threads. They once listed habits in the order in which the threads were done. */
    @Test
    fun theSameFilmGivesTheSameFiles() {
        val again = export(everybody = false)
        assertEquals(demo.keys, again.keys)
        assertEquals(emptyList(), demo.keys.filter { demo[it] != again[it] })
    }

    /** What gets published covers our own matches. The film of everybody else stays on the machine that has the data. */
    @Test
    fun onlyOurMatchesAndOurOpponentsAreExported() {
        val graded = film.matches.drop((film.matches.size * 0.4).toInt())
        assertEquals(graded.filter { m -> m.teams.any { it.id in Export.HOME } }.map { it.id }.toSet(), demo.names("fixture"))
        assertEquals(setOf(Season.US, Season.OUR_GC, "red", "blue", Season.GONE), demo.names("reel"))

        val all = export(everybody = true)
        assertEquals(graded.map { it.id }.toSet(), all.names("fixture"))
        assertTrue(Season.STRANGER in all.names("reel"))
    }

    @Test
    fun aTeamThatNoLongerPlaysHasNoNextMatch() {
        assertEquals(setOf(Season.US, Season.OUR_GC, "red", "blue"), demo.names("upcoming"), "and its page from last time is gone, too")
        val listed = demo.getValue("data/files.json").trim('[', ']').split(',').map { "data/" + it.trim('"') }
        assertEquals(demo.keys.filter { it.startsWith("data/") }.toSet() - "data/files.json", listed.toSet())
    }

    @Test
    fun everyRowOfTheTablesHasACellForEveryColumn() {
        val lines = demo.getValue("results/README.md").lines()
        for ((above, row) in lines.zipWithNext()) if (above.startsWith("|") && row.startsWith("|")) assertEquals(above.count { it == '|' }, row.count { it == '|' }, row)
        assertEquals(emptyList(), lines.filter { "NaN" in it || "null" in it || "Infinity" in it })
        assertTrue(lines.count { it.startsWith("|---") } > 8)
    }

    private companion object {
        val film by lazy { Season.film() }
        val demo by lazy { export(everybody = false) }

        /** Everything that is written, by name. The folder still holds a page from an earlier export. */
        fun export(everybody: Boolean): Map<String, String> {
            val folder = createTempDirectory("dejavu")
            val data = folder.resolve("data")
            data.resolve("upcoming").createDirectories().resolve("${Season.GONE}.json").writeText("{}")
            Export(film, data, folder.resolve("results")).run(everybody)
            val files = Files.walk(folder).use { all -> all.filter(Files::isRegularFile).toList() }.associate { folder.relativize(it).invariantSeparatorsPathString to it.readText() }
            folder.toFile().deleteRecursively()
            return files
        }
    }
}

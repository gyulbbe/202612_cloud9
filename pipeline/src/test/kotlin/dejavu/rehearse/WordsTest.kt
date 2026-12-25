package dejavu.rehearse

import dejavu.maps.Atlas
import dejavu.maps.Kit
import dejavu.rehearsal.Voice
import java.nio.file.Files
import java.nio.file.Path
import kotlin.io.path.invariantSeparatorsPathString
import kotlin.test.Test
import kotlin.test.assertEquals

/** The orders are put together from recordings, and nobody notices a missing one before a friend stands there and hears nothing. */
class WordsTest {
    private val places = Atlas.maps.flatMap { Atlas[it].callouts }.map { it.label }.distinct()
    private val words = places.flatMap { listOf("walk/${Voice.slug(it)}", "towards/${Voice.slug(it)}", Voice.from(it), Voice.waitAt(it)) } +
        Kit.abilities.filter { Kit.isPositional(it.id) }.map { Voice.use(it.id) } + Voice.COUNTDOWN + Voice.NOW + Voice.AT_THE_START + Voice.FREE

    @Test
    fun everythingThatAStandInCanBeToldIsRecorded() {
        assertEquals(emptyList(), words.filterNot(Voice()::isRecorded))
    }

    @Test
    fun andNothingElse() {
        val folder = Path.of("../web/public/voice")
        val files = Files.walk(folder).use { all -> all.filter(Files::isRegularFile).map { folder.relativize(it).invariantSeparatorsPathString }.toList() }
        assertEquals(words.map { "$it.mp3" }.sorted(), files.sorted())
    }
}

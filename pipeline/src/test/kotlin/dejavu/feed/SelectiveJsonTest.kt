package dejavu.feed

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class SelectiveJsonTest {
    private fun parse(text: String) = SelectiveJson(setOf("a", "b", "list", "kills"), setOf("kills")).parse(text.toByteArray())

    @Test
    fun keepsWhatWasAskedForAtAnyDepth() {
        val o = parse("""{"a":{"b":"x","c":{"b":"hidden"}},"list":[{"a":1},{"a":2.5}],"rest":[[1],{"a":{}}]}""")
        assertEquals("x", o.obj("a")?.text("b"))
        assertFalse(o.has("rest"))
        assertFalse(o.obj("a")!!.has("c"))
        assertEquals(listOf(1.0, 2.5), o.list("list").map { it.number("a") })
    }

    @Test
    fun keepsAllEntriesOfADictionary() {
        assertEquals("vandal", parse("""{"kills":{"vandal":2}}""").obj("kills")?.firstKey())
    }

    @Test
    fun aMissingOrOddValueIsNull() {
        val o = parse("""{"a":null,"b":[1,2]}""")
        assertEquals(null, o.text("a"))
        assertTrue(o.list("b").isEmpty())
        assertFailsWith<IllegalArgumentException> { parse("[1]") }
    }
}

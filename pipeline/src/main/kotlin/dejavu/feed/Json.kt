package dejavu.feed

import com.fasterxml.jackson.core.JsonFactory
import com.fasterxml.jackson.core.JsonParser
import com.fasterxml.jackson.core.JsonToken
import com.fasterxml.jackson.core.StreamReadFeature

/** A JSON object reduced to the keys we asked for. */
class Obj(private val fields: Map<String, Any?>) {
    fun obj(key: String): Obj? = fields[key] as? Obj
    fun text(key: String): String? = fields[key] as? String
    fun number(key: String): Double? = (fields[key] as? Number)?.toDouble()
    fun int(key: String): Int? = (fields[key] as? Number)?.toInt()
    fun flag(key: String): Boolean = fields[key] == true
    fun has(key: String): Boolean = key in fields

    /** The name of the first entry, for dictionaries such as "weaponKills": {"vandal": 1}. */
    fun firstKey(): String? = fields.keys.firstOrNull()

    @Suppress("UNCHECKED_CAST")
    fun list(key: String): List<Obj> = fields[key] as? List<Obj> ?: emptyList()
}

/**
 * Reads only what the analysis needs.
 *
 * A match is about 140 MB of JSON once unpacked and most of it is running statistics that are repeated in every event.
 * Skipping those subtrees while parsing, instead of building them and throwing them away, is what makes a full rebuild
 * of 857 matches take a minute instead of ten.
 *
 * @param wanted keys to keep, at any depth
 * @param dictionaries wanted keys whose value is keyed by data ("weaponKills": {"vandal": 1}), so all entries are kept
 */
class SelectiveJson(private val wanted: Set<String>, private val dictionaries: Set<String> = emptySet()) {
    private val factory = JsonFactory.builder().enable(StreamReadFeature.USE_FAST_DOUBLE_PARSER).build()

    fun parse(bytes: ByteArray, length: Int = bytes.size): Obj =
        factory.createParser(bytes, 0, length).use { p ->
            require(p.nextToken() == JsonToken.START_OBJECT) { "a feed line must be a JSON object" }
            readObject(p)
        }

    private fun readObject(p: JsonParser): Obj {
        val out = HashMap<String, Any?>(16)
        while (p.nextToken() != JsonToken.END_OBJECT) {
            val key = p.currentName()
            p.nextToken()
            when (key) {
                !in wanted -> p.skipChildren()
                in dictionaries -> out[key] = readDictionary(p)
                else -> out[key] = readValue(p)
            }
        }
        return Obj(out)
    }

    private fun readDictionary(p: JsonParser): Obj? {
        if (p.currentToken() != JsonToken.START_OBJECT) return null
        val out = LinkedHashMap<String, Any?>()
        while (p.nextToken() != JsonToken.END_OBJECT) {
            val key = p.currentName()
            p.nextToken()
            out[key] = readValue(p)
        }
        return Obj(out)
    }

    private fun readValue(p: JsonParser): Any? = when (p.currentToken()) {
        JsonToken.START_OBJECT -> readObject(p)
        JsonToken.START_ARRAY -> buildList {
            while (p.nextToken() != JsonToken.END_ARRAY) {
                if (p.currentToken() == JsonToken.START_OBJECT) add(readObject(p)) else p.skipChildren()
            }
        }
        JsonToken.VALUE_STRING -> p.text
        JsonToken.VALUE_NUMBER_INT -> p.longValue
        JsonToken.VALUE_NUMBER_FLOAT -> p.doubleValue
        JsonToken.VALUE_TRUE -> true
        JsonToken.VALUE_FALSE -> false
        else -> null
    }
}

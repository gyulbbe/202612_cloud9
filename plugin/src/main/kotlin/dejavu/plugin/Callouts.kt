package dejavu.plugin

import com.google.gson.JsonParser
import dejavu.rehearsal.Place
import dejavu.rehearsal.Spot

/** The map callouts packaged with the plugin for completion and casting. */
internal object Callouts {
    private val maps: Map<String, List<Place>> by lazy(::readMaps)

    fun names(): List<String> = maps.keys.sorted()

    fun places(map: String): List<Place>? = maps[map.lowercase()]

    private fun readMaps(): Map<String, List<Place>> {
        val resource = checkNotNull(javaClass.getResourceAsStream("/maps.json"))
        val root = resource.bufferedReader().use { JsonParser.parseReader(it).asJsonObject }
        return root.getAsJsonArray("maps").associate { item ->
            val map = item.asJsonObject
            val places = map.getAsJsonArray("callouts").map { callout ->
                val json = callout.asJsonObject
                Place(json.get("label").asString, Spot(json.get("x").asInt, json.get("y").asInt))
            }
            map.get("map").asString to places
        }
    }
}

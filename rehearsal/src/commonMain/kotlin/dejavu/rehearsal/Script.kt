package dejavu.rehearsal

import kotlin.math.roundToInt

/**
 * A round that somebody wrote by hand, for example after they saw it on a VOD: names of places and seconds, no meters.
 *
 * All of it fits into the address of a page. Whoever opens that on a phone hears their orders, so nobody needs a server
 * to play a round of their own.
 *
 * @property side "attack" or "defense": what the stand-ins play
 */
public data class Script(val map: String, val side: String, val parts: List<Part>) {
    /** What one stand-in has to do, line by line as it was written. */
    public data class Part(val agent: String, val lines: List<Line>)

    /**
     * One thing to do.
     *
     * @property at the second of the round. Null for what is done before it starts.
     * @property place where to go. Null for wherever they are.
     * @property ability what to use. Null when they only have to be there.
     */
    public data class Line(val at: Double?, val place: String?, val ability: String?)

    /** What is wrong with [map] when these are all the [maps] there are. */
    public fun noSuchMap(maps: List<String>): Problem.NoSuchMap? = if (Voice.slug(map) in maps) null else Problem.NoSuchMap(map, closest(map, maps))

    /** Only what [agent] has to do. */
    public fun only(agent: String): Script = copy(parts = parts.filter { Voice.slug(it.agent) == Voice.slug(agent) })

    /** For an address: `haven.defense~viper_.b-site.toxic-screen_.c-link_65.c-garage_220..snake-bite`, with tenths of a second. */
    public val text: String
        get() = (listOf("${Voice.slug(map)}.$side") + parts.map { part -> (listOf(Voice.slug(part.agent)) + part.lines.map(::word)).joinToString("_") }).joinToString("~")

    private fun word(line: Line): String {
        val second = line.at?.let { (it * 10).roundToInt() } ?: ""
        return "$second.${line.place?.let(Voice::slug).orEmpty()}" + line.ability?.let { ".${Voice.slug(it)}" }.orEmpty()
    }

    public companion object {
        /** Reads [text] again. Null when a part of it is missing: chat programs like to cut long addresses. */
        public fun of(text: String): Script? {
            val parts = text.split('~')
            val (map, side) = parts.first().split('.').takeIf { it.size == 2 && it[0].isNotEmpty() && it[1] in SIDES } ?: return null
            return Script(map, side, parts.drop(1).map { part(it) ?: return null }.ifEmpty { return null })
        }

        private fun part(text: String): Part? {
            val words = text.split('_')
            return Part(words.first().ifEmpty { return null }, words.drop(1).map { line(it) ?: return null })
        }

        private fun line(word: String): Line? {
            val fields = word.split('.').takeIf { it.size in 2..3 } ?: return null
            val second = fields[0].ifEmpty { null }?.let { it.toIntOrNull() ?: return null }
            return Line(second?.let { it / 10.0 }, fields[1].ifEmpty { null }, fields.getOrNull(2)?.ifEmpty { null })
        }

        private val SIDES = setOf("attack", "defense")
    }
}

/**
 * Puts what somebody wrote on a map: every name gets its place, and every walk leads around the walls.
 *
 * @param places the names that players use on this map
 * @param floor where people can walk. Without it, every walk is a straight line. Nobody gets anywhere faster than that,
 *   so what is too far then is too far in any case.
 */
public class Casting(private val places: List<Place>, private val floor: Floor? = null, private val voice: Voice = Voice()) {
    private val known = places.associateBy { Voice.slug(it.name) }
    private val check = Check(voice)

    /** What is wrong, and the number of the line in [Script.Part.lines]. */
    public data class Flaw(val line: Int, val problem: Problem)

    /**
     * The part as orders for a person. Null as long as there is a name in it that nobody knows.
     *
     * @param side "attack" or "defense", to know where they come in before the round
     */
    public fun seat(part: Script.Part, side: String? = null): Seat? {
        if (unknown(part).isNotEmpty()) return null
        fun find(name: String) = known.getValue(Voice.slug(name)).let { place -> floor?.let { place.copy(spot = it.nearest(place.spot)) } ?: place }
        val before = part.lines.filter { it.at == null }
        // Whoever has no place to wait stays where they used something last.
        val start = find((before.lastOrNull { it.ability == null } ?: before.lastOrNull { it.place != null })?.place ?: return null)
        val setUp = before.mapNotNull { line -> line.ability?.let { Use(0.0, line.place?.let(::find) ?: start, Voice.slug(it)) } }
        var here = start
        val orders = part.lines.filter { it.at != null }.map { line ->
            val at = checkNotNull(line.at)
            val there = line.place?.let(::find) ?: here
            if (line.ability != null) return@map Use(at, there, Voice.slug(line.ability))
            Move(at, there, floor?.way(here.spot, there.spot) ?: Way(listOf(here.spot, there.spot))).also { here = there }
        }
        return Seat(Voice.slug(part.agent), setUp, start, orders, before = Seat.waysBefore(setUp, start, side?.let(places::spawn), floor))
    }

    /** What nobody could do, or nobody would understand. Rounds are fine when this is empty. */
    public fun flaws(part: Script.Part): List<Flaw> {
        unknown(part).ifEmpty { null }?.let { return it }
        val seat = seat(part) ?: return listOf(Flaw(0, Problem.Nowhere))
        // Orders are counted without what comes before the round. Of that, the last thing is to blame.
        val timed = part.lines.indices.filter { part.lines[it].at != null }
        val setUps = part.lines.indices.filter { part.lines[it].at == null && part.lines[it].ability != null }
        return check.problems(seat).map { problem -> Flaw(problem.order?.let(timed::get) ?: setUps.last(), problem) }
    }

    private fun unknown(part: Script.Part): List<Flaw> = part.lines.flatMapIndexed { i, line ->
        listOfNotNull(
            line.place?.takeIf { Voice.slug(it) !in known }?.let { Flaw(i, Problem.NoSuchPlace(it, closest(it, places.map { place -> place.name }))) },
            line.ability?.takeIf { !voice.isRecorded(Voice.use(it)) }?.let { Flaw(i, Problem.NoSuchAbility(it, closest(Voice.slug(it), voice.abilities))) },
        )
    }
}

/** Of all [names], the one that [name] was most likely meant to be. Null when it is like none of them. */
private fun closest(name: String, names: List<String>): String? =
    names.map { it to edits(name.lowercase(), it.lowercase()) }.minByOrNull { it.second }?.takeIf { it.second <= name.length / 3 }?.first

/** How many letters one has to add, drop or change to turn [a] into [b] (Levenshtein). */
private fun edits(a: String, b: String): Int {
    var above = IntArray(b.length + 1) { it }
    for (i in a.indices) {
        val row = IntArray(b.length + 1)
        row[0] = i + 1
        for (j in b.indices) row[j + 1] = minOf(row[j] + 1, above[j + 1] + 1, above[j] + if (a[i] == b[j]) 0 else 1)
        above = row
    }
    return above.last()
}

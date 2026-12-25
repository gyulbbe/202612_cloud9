package dejavu.rehearsal

/**
 * A round for friends who defend, written down from a VOD. The times are those on the clock of the game:
 *
 *     val garage = defense("haven") {
 *         seat("viper") {
 *             setUp("toxic-screen", "B Site")
 *             start("C Link")
 *             walk("1:33", "C Garage")
 *             use("1:18", "snake-bite")
 *         }
 *     }
 *
 * The plugin for IntelliJ reads the same out of the file, without running it.
 */
public fun defense(map: String, write: RoundWriter.() -> Unit): Script = Script(map, "defense", RoundWriter().apply(write).parts)

/** A round for friends who attack. */
public fun attack(map: String, write: RoundWriter.() -> Unit): Script = Script(map, "attack", RoundWriter().apply(write).parts)

@DslMarker
public annotation class Writing

@Writing
public class RoundWriter internal constructor() {
    internal val parts = ArrayList<Script.Part>()

    /** What one friend has to do, who plays [agent]. */
    public fun seat(agent: String, write: SeatWriter.() -> Unit) {
        parts += Script.Part(agent, SeatWriter().apply(write).lines)
    }
}

@Writing
public class SeatWriter internal constructor() {
    internal val lines = ArrayList<Script.Line>()

    /** Before the round they go to [place] and use [ability]. */
    public fun setUp(ability: String, place: String) {
        lines += Script.Line(null, place, ability)
    }

    /** Where they wait for the round to start. */
    public fun start(place: String) {
        lines += Script.Line(null, place, null)
    }

    public fun walk(clock: String, place: String) {
        lines += Script.Line(second(clock), place, null)
    }

    /** Without a [place], they use it wherever their last walk has led them. */
    public fun use(clock: String, ability: String, place: String? = null) {
        lines += Script.Line(second(clock), place, ability)
    }

    private fun second(clock: String) = requireNotNull(Clock.second(clock)) { Clock.never(clock) }
}

/** The clock of the game. It shows 1:40 when a round starts, and runs backward. */
public object Clock {
    private const val STARTS = 100
    private val TIME = Regex("""(\d):([0-5]\d)""")

    /** How many seconds of the round are over when it shows [text]. Null when it never does. */
    public fun second(text: String): Double? {
        val (minutes, seconds) = TIME.matchEntire(text)?.destructured ?: return null
        return (STARTS - 60 * minutes.toInt() - seconds.toInt()).takeIf { it >= 0 }?.toDouble()
    }

    /** What it shows after so many [seconds]. */
    public fun at(seconds: Double): String = (STARTS - seconds.toInt()).let { "${it / 60}:${(it % 60).toString().padStart(2, '0')}" }

    /** For whoever wrote a time that does not exist. */
    public fun never(text: String): String = "The clock never shows \"$text\". A round starts at ${at(0.0)}."
}

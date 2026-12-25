package dejavu.rehearsal

import kotlin.math.ceil

/** Why a person could not do what a round asks of them. */
public sealed interface Problem {
    /** Which of [Seat.orders] is to blame, or null when it is what they set up. */
    public val order: Int?

    /** In a sentence, for whoever wrote the round. */
    public val words: String

    /** They would have to be somewhere before they can get there. */
    public data class TooFar(override val order: Int, val meters: Double, val seconds: Double) : Problem {
        override val words: String get() = "Too far: ${ceil(meters).toInt()} meters in ${counted(seconds)}. A person needs about ${ceil(Stride.seconds(meters)).toInt()}."
        private fun counted(s: Double) = (ceil(s * 10) / 10).let { if (it == ceil(it)) "${it.toInt()} seconds" else "$it seconds" }
    }

    /** The voice would have to say two things at once. */
    public data class SpokenOver(override val order: Int) : Problem {
        override val words: String get() = "Nobody would hear this: the voice is still busy with the order before."
    }

    public data class TooMany(override val order: Int?, val what: String, val most: Int) : Problem {
        override val words: String get() = "More than $most $what are too much for one person."
    }

    /** Orders come in the order in which they are done, and end when everybody starts to play as they like. */
    public data class OutOfTime(override val order: Int) : Problem {
        override val words: String get() = "An order needs a time between ${Clock.at(0.0)} and ${Clock.at(Seat.ENDS)}, and not before the one above it."
    }

    /** @property meant the name that they probably had in mind */
    public data class NoSuchMap(val name: String, val meant: String?) : Problem {
        override val order: Int? get() = null
        override val words: String get() = "Nobody knows a map called \"$name\"." + orDidThey(meant)
    }

    public data class NoSuchPlace(val name: String, val meant: String?) : Problem {
        override val order: Int? get() = null
        override val words: String get() = "Nobody knows a place called \"$name\" on this map." + orDidThey(meant)
    }

    public data class NoSuchAbility(val name: String, val meant: String?) : Problem {
        override val order: Int? get() = null
        override val words: String get() = "The voice has no words for \"$name\"." + orDidThey(meant)
    }

    public data object Nowhere : Problem {
        override val order: Int? get() = null
        override val words: String get() = "Say where they wait for the round to start."
    }
}

private fun orDidThey(mean: String?) = mean?.let { " Did you mean \"$it\"?" }.orEmpty()

/**
 * Finds what a person could not do. Rounds made from film never have such problems, rounds written by hand often do.
 *
 * The same check runs in three places: under the cursor in IntelliJ, in the build of the website, and in the tests.
 */
public class Check(private val voice: Voice = Voice()) {
    public fun problems(seat: Seat): List<Problem> = outOfTime(seat).ifEmpty { tooMany(seat) + tooFar(seat) + spokenOver(seat) }

    private fun outOfTime(seat: Seat): List<Problem> = seat.orders.indices
        .filter { i -> seat.orders[i].at !in 0.0..Seat.ENDS || i > 0 && seat.orders[i].at < seat.orders[i - 1].at }.map { Problem.OutOfTime(it) }

    private fun tooMany(seat: Seat): List<Problem> = buildList {
        if (seat.setUp.size > Seat.MOST_SET_UPS) add(Problem.TooMany(null, "abilities to set up", Seat.MOST_SET_UPS))
        seat.orders.withIndex().filter { it.value is Move }.getOrNull(Seat.MOST_MOVES)?.let { add(Problem.TooMany(it.index, "walks", Seat.MOST_MOVES)) }
        seat.orders.withIndex().filter { it.value is Use }.getOrNull(Seat.MOST_USES)?.let { add(Problem.TooMany(it.index, "abilities", Seat.MOST_USES)) }
    }

    /** A walk has to be over before the next one begins, and nearly over before they use something at its end. */
    private fun tooFar(seat: Seat): List<Problem> = seat.orders.indices.mapNotNull { i ->
        val order = seat.orders[i]
        val before = (0 until i).lastOrNull { seat.orders[it] is Move } ?: return@mapNotNull null
        val walk = seat.orders[before] as Move
        val late = when (order) {
            is Move -> walk.arrives > order.at + SLACK
            is Use -> seat.whereAt(order.at).metersTo(order.place.spot) > Seat.CLOSE
        }
        if (late) Problem.TooFar(before, walk.way.meters, order.at - walk.at) else null
    }.distinctBy { it.order }

    private fun spokenOver(seat: Seat): List<Problem> {
        var free = 0.0
        return seat.orders.indices.mapNotNull { i ->
            val order = seat.orders[i]
            // An ability needs its name and "now". The countdown gets shorter when there is no time for it.
            val words = when (order) {
                is Move -> voice.seconds(Voice.move(order))
                is Use -> voice.seconds(Voice.use(order.ability)) + Voice.BREATH
            }
            // Whatever would begin before the round does has been told before.
            val begins = order.at - words
            val over = begins >= 0 && begins < free
            free = order.at + if (order is Use) voice.seconds(Voice.NOW) else 0.0
            if (over) Problem.SpokenOver(i) else null
        }
    }

    private companion object {
        /** Seconds nobody would notice. */
        const val SLACK = 0.25
    }
}

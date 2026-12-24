package dejavu.export

import dejavu.engine.Forecast
import dejavu.engine.Verdict
import dejavu.habit.Families
import dejavu.habit.Preview

/** The part of the brief a spot belongs to. */
enum class Kind {
    /** On the numbered list and on the map: this player does it, others do not. */
    OWN,

    /** Where their spikes go down. */
    PLANT,

    /** It will happen, but everybody does it here. */
    STANDARD,

    /** Film makes it look like a habit. We do not believe it. */
    TRAP,
    ;

    val id: String get() = name.lowercase()

    companion object {
        /** Film says "a third of the time" and people start to plan for it. */
        private const val NOTICED = 0.35

        /** Null when there is nothing to say. */
        fun of(family: String, f: Forecast, film: Double): Kind? = when {
            // If film and forecast agree it is no trap, just something everybody does.
            f.verdict == Verdict.NOISE -> if (film < NOTICED) null else if (f.probability <= 0.75 * film) TRAP else STANDARD
            family == Families.PLANTS.id -> PLANT
            f.ownHabit -> OWN
            else -> STANDARD
        }
    }
}

/** How likely players were to pick an agent, seen from before the match. Filled from the previews of [Families.AGENTS]. */
class Picks(previews: Iterable<Preview>) {
    private data class Seat(val match: Int, val who: String, val map: String?)

    private val chances: Map<Seat, Map<String, Double>> = previews.associate { p ->
        Seat(p.line.match, p.line.who, p.pool.key.map) to p.pool.habits.indices.associate { p.pool.habits[it].label to p.forecasts[it].probability }
    }

    /** Null when the habit does not depend on an agent, or when we have never seen the player on the map. */
    fun chance(p: Preview): Double? = p.pool.key.agent?.let { agent -> chances[Seat(p.line.match, p.line.who, p.pool.key.map)]?.getOrDefault(agent, 0.0) }

    /**
     * Whether [p] belongs on the brief. Habits on an agent they will hardly pick would only take up space.
     *
     * Never looks at what was picked in the end: the evening before, nobody knew.
     */
    fun isWorthSaying(p: Preview): Boolean = (chance(p) ?: 1.0) >= LIKELY_ENOUGH

    companion object {
        const val LIKELY_ENOUGH = 0.2
    }
}

package dejavu.rehearsal

/** A place that has a name, for example "C Garage". */
public data class Place(val name: String, val spot: Spot)

/** Something a stand-in is told to do in the round. [at] is the second at which the voice has said it. */
public sealed interface Order {
    public val at: Double
    public val place: Place
}

/**
 * "Walk to C Garage." They stay there until they hear something else.
 *
 * At second 0 it is the plan they know before the round starts, so nobody has to say it.
 *
 * @property towards for a few steps on C Site, "walk to C Site" says nothing. Then it is "move towards C Window".
 */
public data class Move(override val at: Double, override val place: Place, val way: Way, val towards: String? = null) : Order {
    /** The second at which somebody who listens gets there. */
    public val arrives: Double get() = at + Stride.seconds(way.meters)
}

/**
 * "Snake Bite. Three, two, one, now."
 *
 * @property ability as the match feed calls it, for example "snake-bite"
 * @property place where the player stood. Nobody knows from the feed where the ability landed.
 * @property facing where they looked, in degrees clockwise from the right of the map. Null when it does not matter.
 */
public data class Use(override val at: Double, override val place: Place, val ability: String, val facing: Int? = null) : Order

/**
 * What one of the five stand-ins has to do in one round.
 *
 * @property setUp what to put down before the round starts, one after the other. There is no hurry, so [Order.at] is 0.
 * @property start where they stand when it starts
 * @property orders what they do during the round, in this order
 * @property leftOut how many abilities the player really used that a stand-in is not asked for
 * @property before the ways before the round: to each thing in [setUp], one after the other, and then to [start]
 */
public class Seat(
    public val agent: String,
    public val setUp: List<Use>,
    public val start: Place,
    public val orders: List<Order>,
    public val leftOut: Int = 0,
    public val before: List<Way> = waysBefore(setUp, start),
) {
    public val moves: List<Move> get() = orders.filterIsInstance<Move>()
    public val uses: List<Use> get() = orders.filterIsInstance<Use>()

    /** Where somebody is who does what they are told, [second] seconds into the round. */
    public fun whereAt(second: Double, stride: Stride = Stride): Spot {
        var from = start.spot
        for (move in moves) {
            val walked = (second - move.at - stride.reaction) * stride.metersPerSecond
            if (walked < 0) return from
            if (walked < move.way.meters) return move.way.after(walked)
            from = move.way.corners.last()
        }
        return from
    }

    public companion object {
        /** More than this nobody can do while somebody else shoots at them. */
        public const val MOST_MOVES: Int = 3
        public const val MOST_USES: Int = 3

        /** Before the round starts nobody is in a hurry, and nobody has to remember anything. */
        public const val MOST_SET_UPS: Int = 4

        /** Meters. Whoever is this close to where an ability was used can use it. */
        public const val CLOSE: Double = 3.0

        /** After this many seconds everybody plays as they like. By then two teams have met, and no round is like another. */
        public const val ENDS: Double = 30.0

        /**
         * The ways of [Seat.before]. The first one begins where the team comes in.
         *
         * @param spawn without it, they are at their first place already
         * @param floor leads them around the walls. Without it, they walk straight.
         */
        public fun waysBefore(setUp: List<Use>, start: Place, spawn: Spot? = null, floor: Floor? = null): List<Way> {
            val stops = setUp.map { it.place.spot } + start.spot
            return (listOf(spawn ?: stops.first()) + stops).zipWithNext { a, b -> floor?.walk(a, b) ?: Way(listOf(a, b)) }
        }
    }
}

/** Where the side "attack" or "defense" comes in before every round. Null on a map without a name for it. */
public fun List<Place>.spawn(side: String): Spot? = firstOrNull { it.name == if (side == "attack") "Attacker Spawn" else "Defender Spawn" }?.spot

/** The pace of somebody who has to listen first. */
public open class Stride(
    /** Seconds between the last word and the first step. */
    public val reaction: Double,
    public val metersPerSecond: Double,
) {
    /** How long it takes to hear an order and then walk this far. */
    public fun seconds(meters: Double): Double = reaction + meters / metersPerSecond

    /** What we count on: a second to react, then running with a rifle in hand. */
    public companion object : Stride(reaction = 1.0, metersPerSecond = 5.4)
}

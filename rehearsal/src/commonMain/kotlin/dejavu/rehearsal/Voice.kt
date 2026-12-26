package dejavu.rehearsal

/**
 * The words that somebody hears in one ear.
 *
 * There is one recording for every phrase, so any round on any map can be spoken without making new ones. Phrases have
 * names such as "walk/c-garage" or "use/snake-bite".
 *
 * @param recorded how many seconds each recording lasts
 */
public class Voice(private val recorded: Map<String, Double> = RECORDINGS) {
    public fun isRecorded(phrase: String): Boolean = phrase in recorded

    /** Every ability that it can say, as the match feed calls them. */
    public val abilities: List<String> get() = recorded.keys.filter { it.startsWith("use/") }.map { it.substringAfter('/') }

    /** How many seconds [phrase] takes to say. What nobody has recorded yet gets a guess on the safe side. */
    public fun seconds(phrase: String): Double = recorded[phrase] ?: (0.5 + 0.08 * phrase.substringAfter('/').length)

    /**
     * What somebody hears before the round, from the moment they ask for it: one ability after the other, with time to
     * walk there and use it. Then where to wait, and what to do as soon as the round starts.
     */
    public fun setUp(seat: Seat): List<Cue> {
        val cues = ArrayList<Cue>()
        var free = 0.0
        fun say(phrase: String) { cues += Cue(free, phrase, seconds(phrase)); free = cues.last().until + BREATH }
        for ((use, way) in seat.setUp.zip(seat.before)) {
            say(from(use.place.name))
            say(use(use.ability))
            free += Stride.seconds(way.meters) + HANDS
        }
        say(waitAt(seat.start.name))
        val first = everything(seat.orders).filter { it.from < 0 && it.phrase !in COUNTDOWN }
        if (first.isNotEmpty()) say(AT_THE_START)
        first.forEach { say(it.phrase) }
        return cues
    }

    /** How many seconds after they ask for it somebody has put down everything, stands where they wait and has heard it all. */
    public fun settled(seat: Seat): Double {
        val cues = setUp(seat)
        val sent = cues.first { it.phrase == waitAt(seat.start.name) }.until
        return maxOf(cues.last().until, sent + Stride.seconds(seat.before.last().meters))
    }

    /**
     * What somebody hears during the round, second by second, until they may play as they like.
     *
     * @param lead so many seconds before the round it begins, with "three, two, one". The cues count from there.
     */
    public fun round(seat: Seat, lead: Double = 0.0): List<Cue> {
        val orders = script(seat.orders)
        val free = Cue(maxOf(Seat.ENDS, (orders.lastOrNull()?.until ?: 0.0) + BREATH), FREE, seconds(FREE))
        val count = COUNTDOWN.mapIndexed { i, word -> Cue((i - COUNTDOWN.size).toDouble(), word, seconds(word)) }
        return (count + orders + free).map { it.copy(from = it.from + lead) }.filter { it.from >= 0 }
    }

    /** The words for [orders]. What would have to begin before the round does is left out: they have heard it in the [setUp]. */
    public fun script(orders: List<Order>): List<Cue> = everything(orders).filter { it.from >= 0 }

    /** For each of [orders], the second at which the voice begins with it. 0 when they have heard it before the round. */
    public fun begins(orders: List<Order>): List<Double> {
        val cues = everything(orders)
        return orders.indices.map { maxOf(0.0, cues[everything(orders.take(it)).size].from) }
    }

    private fun everything(orders: List<Order>): List<Cue> {
        val cues = ArrayList<Cue>()
        for (order in orders) cues += when (order) {
            is Move -> listOf(ending(order.at, move(order)))
            is Use -> countdown(order, cues.lastOrNull()?.until ?: Double.NEGATIVE_INFINITY)
        }
        return cues
    }

    /** The name, as much of "three, two, one" as there is time for after second [free], and "now" exactly when it has to happen. */
    private fun countdown(order: Use, free: Double): List<Cue> {
        val name = use(order.ability)
        val now = Cue(order.at, NOW, seconds(NOW))
        val counted = COUNTDOWN.mapIndexed { i, word -> Cue(order.at - COUNTDOWN.size + i, word, seconds(word)) }
        val count = counted.indices.map { counted.drop(it) }.firstOrNull { it.first().from - BREATH - seconds(name) >= free + BREATH }.orEmpty()
        return listOf(ending((count.firstOrNull() ?: now).from - BREATH, name)) + count + now
    }

    private fun ending(at: Double, phrase: String): Cue = seconds(phrase).let { Cue(at - it, phrase, it) }

    public companion object {
        public val COUNTDOWN: List<String> = listOf("count/three", "count/two", "count/one")
        public const val NOW: String = "count/now"
        public const val AT_THE_START: String = "say/when-it-starts"
        public const val FREE: String = "say/now-play-freely"

        /**
         * So many seconds before the round somebody starts the voice. The clock of the game shows them to all five, so
         * their phones run together without being connected, and both hands are back on the keyboard in time.
         */
        public const val LEAD: Double = 5.0

        /** Seconds between the beginning of the buy phase and the round. Only the first one of each half is longer. */
        public const val BUY_PHASE: Double = 30.0

        /** Seconds of silence between two phrases. */
        public const val BREATH: Double = 0.12

        /** Seconds it takes to aim and use one ability before the round, when nobody is in a hurry. */
        public const val HANDS: Double = 3.0

        public fun move(order: Move): String = order.towards?.let { "towards/${slug(it)}" } ?: "walk/${slug(order.place.name)}"
        public fun use(ability: String): String = "use/${slug(ability)}"
        public fun from(place: String): String = "from/${slug(place)}"
        public fun waitAt(place: String): String = "wait/${slug(place)}"

        public fun slug(name: String): String = name.lowercase().replace(' ', '-').replace('/', '-')
    }
}

/** One recording: the second at which it begins, and how long it lasts. */
public data class Cue(val from: Double, val phrase: String, val seconds: Double) {
    public val until: Double get() = from + seconds
}

@file:OptIn(ExperimentalJsExport::class)

package dejavu.rehearsal

/** What the web app has to know about people: plain numbers, all in meters and seconds. */
@JsExport
public class Rules internal constructor() {
    /** When everybody starts to play as they like. */
    public val ends: Double = Seat.ENDS
    public val metersPerSecond: Double = Stride.metersPerSecond

    /** So many seconds before the round a stand-in starts the voice. */
    public val lead: Double = Voice.LEAD

    /** An order counts as done when it is done this close to the right place and the right second. */
    public val meters: Double = Score.METERS
    public val seconds: Double = Score.SECONDS
}

@JsExport
public fun rules(): Rules = Rules()

/** How the name of a place or an ability is written in the name of a recording: "C Garage" is "c-garage". */
@JsExport
public fun slug(name: String): String = Voice.slug(name)

/** A recording, the second at which it begins, and how long it lasts. */
@JsExport
public class Phrase internal constructor(public val name: String, public val from: Double, public val seconds: Double)

/** How one order went: done, elsewhere, off time or missed, and by how many meters and seconds. */
@JsExport
public class Mark internal constructor(public val result: String, public val meters: Double?, public val seconds: Double?)

/** One stand-in's part in a round. The web app builds it order by order from the files that the pipeline wrote. */
@JsExport
public class StandIn(private val agent: String, start: String, x: Int, y: Int) {
    private val start = Place(start, Spot(x, y))
    private val before = ArrayList<Use>()
    private val orders = ArrayList<Order>()
    private val seat get() = Seat(agent, before, start, orders)

    public fun setUp(ability: String, place: String, x: Int, y: Int): StandIn = apply { before += Use(0.0, Place(place, Spot(x, y)), ability) }

    public fun use(at: Double, ability: String, place: String, x: Int, y: Int): StandIn = apply { orders += Use(at, Place(place, Spot(x, y)), ability) }

    /** @param corners x and y of every corner of the way, one after the other */
    public fun walk(at: Double, place: String, towards: String?, corners: Array<Int>): StandIn = apply {
        val way = Way(corners.toList().chunked(2) { (x, y) -> Spot(x, y) })
        orders += Move(at, Place(place, way.corners.last()), way, towards)
    }

    /** x and y of somebody who does what they are told. */
    public fun whereAt(second: Double): Array<Int> = seat.whereAt(second).let { arrayOf(it.x, it.y) }

    /** What they hear before the round, from the moment they ask for it. */
    public fun setUpPhrases(): Array<Phrase> = Voice().setUp(seat).phrases()

    /** What they hear during the round, from [lead] seconds before it starts. */
    public fun roundPhrases(lead: Double = 0.0): Array<Phrase> = Voice().round(seat, lead).phrases()

    /** For every order of the round, the second at which the voice begins with it. 0 when they have heard it before. */
    public fun begins(): Array<Double> = Voice().begins(orders).toTypedArray()

    /** For every order of the round, the second at which somebody who listens has done it. */
    public fun ends(): Array<Double> = orders.map { if (it is Move) it.arrives else it.at }.toTypedArray()

    /**
     * What became of every order to use something: first those for the setup, then the others.
     * @param seconds when they used [abilities], negative before the round
     */
    public fun score(abilities: Array<String>, seconds: Array<Double>, xs: Array<Int>, ys: Array<Int>): Array<Mark> =
        Score.of(seat, abilities.indices.map { Act(seconds[it], abilities[it], Spot(xs[it], ys[it])) }).map { Mark(it.result.name, it.meters, it.seconds) }.toTypedArray()

    private fun List<Cue>.phrases() = map { Phrase(it.phrase, it.from, it.seconds) }.toTypedArray()
}

/** Where people can walk on a map, from its outline in maps.json. */
@JsExport
public class Ground(outline: String) {
    private val floor = Floor.of(outline)

    public fun isOpen(x: Int, y: Int): Boolean = floor.isOpen(Spot(x, y))
    public fun sees(x1: Int, y1: Int, x2: Int, y2: Int): Boolean = floor.sees(Spot(x1, y1), Spot(x2, y2))

    /** x and y all around everything that can be seen from here. */
    public fun view(x: Int, y: Int, meters: Double, rays: Int): Array<Int> = floor.view(Spot(x, y), meters, rays).flatMap { listOf(it.x, it.y) }.toTypedArray()

    /** x and y of the closest place where somebody can stand. */
    public fun nearest(x: Int, y: Int): Array<Int> = floor.nearest(Spot(x, y)).let { arrayOf(it.x, it.y) }

    /** x and y of every corner of the shortest way around the walls, or null when there is none. */
    public fun way(x1: Int, y1: Int, x2: Int, y2: Int): Array<Int>? = floor.way(Spot(x1, y1), Spot(x2, y2))?.corners?.flatMap { listOf(it.x, it.y) }?.toTypedArray()
}

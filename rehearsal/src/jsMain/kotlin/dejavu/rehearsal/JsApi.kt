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

    /** Until then, a buy phase lasts so many seconds. Whoever needs more has to have the clock of the game paused. */
    public val buyPhase: Double = Voice.BUY_PHASE - Voice.LEAD

    /** An order counts as done when it is done this close to the right place and the right second. */
    public val meters: Double = Score.METERS
    public val seconds: Double = Score.SECONDS

    /** So much one person can do: before the round, and during it. */
    public val mostSetUps: Int = Seat.MOST_SET_UPS
    public val mostMoves: Int = Seat.MOST_MOVES
    public val mostUses: Int = Seat.MOST_USES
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
    private val setUp = ArrayList<Use>()
    private val before = ArrayList<Way>()
    private val orders = ArrayList<Order>()
    private val seat get() = if (before.isEmpty()) Seat(agent, setUp, start, orders) else Seat(agent, setUp, start, orders, before = before)

    public fun setUp(ability: String, place: String, x: Int, y: Int): StandIn = apply { setUp += Use(0.0, Place(place, Spot(x, y)), ability) }

    /** The next way before the round, see [Seat.before]. All of them are needed, or none. */
    public fun before(corners: Array<Int>): StandIn = apply { before += way(corners) }

    public fun use(at: Double, ability: String, place: String, x: Int, y: Int): StandIn = apply { orders += Use(at, Place(place, Spot(x, y)), ability) }

    /** @param corners x and y of every corner of the way, one after the other */
    public fun walk(at: Double, place: String, towards: String?, corners: Array<Int>): StandIn = apply {
        val way = way(corners)
        orders += Move(at, Place(place, way.corners.last()), way, towards)
    }

    private fun way(corners: Array<Int>) = Way(corners.toList().chunked(2) { (x, y) -> Spot(x, y) })

    /** x and y of somebody who does what they are told. */
    public fun whereAt(second: Double): Array<Int> = seat.whereAt(second).let { arrayOf(it.x, it.y) }

    /** What they hear before the round, from the moment they ask for it. */
    public fun setUpPhrases(): Array<Phrase> = Voice().setUp(seat).phrases()

    /** Seconds from the moment they ask for it until they have heard everything and stand where they wait. */
    public fun settled(): Double = Voice().settled(seat)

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

/** One thing to do in a round that somebody wrote by hand, with its place on the map. */
@JsExport
public class WrittenOrder internal constructor(public val at: Double?, public val what: String?, public val place: String, public val x: Int, public val y: Int, public val way: Array<Int>?)

/** What nobody could do: the number of the line from 0, one of the names in [Problem], and what is needed to put it into words. */
@JsExport
public class WrittenFlaw internal constructor(public val line: Int, public val kind: String, public val name: String?, public val meters: Double?, public val seconds: Double?)

/** One seat of a written round. It has no [start] as long as there is a name in it that nobody knows. */
@JsExport
public class WrittenSeat internal constructor(
    public val agent: String,
    public val start: WrittenOrder?,
    public val setUp: Array<WrittenOrder>,
    /** x and y of every corner of the ways before the round, see [Seat.before] */
    public val before: Array<Array<Int>>,
    public val orders: Array<WrittenOrder>,
    public val flaws: Array<WrittenFlaw>,
)

/** One thing to do, as it was written: by its names, see [Script.Line]. */
@JsExport
public class WrittenLine internal constructor(public val at: Double?, public val place: String?, public val what: String?)

/** A round that somebody wrote by hand, from the address of the page. */
@JsExport
public class Written internal constructor(private val script: Script) {
    public val map: String get() = script.map
    public val side: String get() = script.side
    public val agents: Array<String> get() = script.parts.map { it.agent }.toTypedArray()

    /** What was written for seat number [seat], counted from 0. */
    public fun lines(seat: Int): Array<WrittenLine> = script.parts[seat].lines.map { WrittenLine(it.at, it.place, it.ability) }.toTypedArray()

    /** The same address for one seat. It is short enough for a code that a phone can read. */
    public fun only(agent: String): String = script.only(agent).text

    /** Everybody's orders on the [ground] of this map, whose callouts have these [names]. */
    public fun seats(ground: Ground, names: Array<String>, xs: Array<Int>, ys: Array<Int>): Array<WrittenSeat> {
        val casting = Casting(names.mapIndexed { i, name -> Place(name, Spot(xs[i], ys[i])) }, ground.floor)
        return script.parts.map { part ->
            val seat = casting.seat(part, script.side)
            WrittenSeat(
                part.agent, seat?.start?.let { WrittenOrder(null, null, it.name, it.spot.x, it.spot.y, null) }, seat?.setUp.written(), seat?.before.orEmpty().map { it.flat() }.toTypedArray(),
                seat?.orders.written(), casting.flaws(part).map(::flaw).toTypedArray(),
            )
        }.toTypedArray()
    }

    private fun List<Order>?.written() = orEmpty().map { WrittenOrder(it.at, (it as? Use)?.ability, it.place.name, it.place.spot.x, it.place.spot.y, (it as? Move)?.way?.flat()) }.toTypedArray()

    private fun flaw(it: Casting.Flaw): WrittenFlaw = when (val p = it.problem) {
        is Problem.TooFar -> WrittenFlaw(it.line, "TooFar", null, p.meters, p.seconds)
        is Problem.SpokenOver -> WrittenFlaw(it.line, "SpokenOver", null, null, null)
        is Problem.TooMany -> WrittenFlaw(it.line, "TooMany", null, null, null)
        is Problem.OutOfTime -> WrittenFlaw(it.line, "OutOfTime", null, null, null)
        is Problem.NoSuchPlace -> WrittenFlaw(it.line, "NoSuchPlace", p.name, null, null)
        is Problem.NoSuchAbility -> WrittenFlaw(it.line, "NoSuchAbility", p.name, null, null)
        Problem.Nowhere -> WrittenFlaw(it.line, "Nowhere", null, null, null)
        // Whoever has a ground knows the map.
        is Problem.NoSuchMap -> error(p.words)
    }
}

/** Null when a part of [text] is missing. */
@JsExport
public fun written(text: String): Written? = Script.of(text)?.let(::Written)

/** Somebody writes a round in the browser: one [seat] after the other, and every [line] belongs to the seat above it. */
@JsExport
public class Writer(private val map: String, private val side: String) {
    private val parts = ArrayList<Script.Part>()

    public fun seat(agent: String): Writer = apply { parts += Script.Part(agent, emptyList()) }

    public fun line(at: Double?, place: String?, what: String?): Writer = apply { parts += parts.removeLast().let { it.copy(lines = it.lines + Script.Line(at, place, what)) } }

    /** For an address, see [Script.text]. */
    public val text: String get() = Script(map, side, parts).text
}

private fun Way.flat() = corners.flatMap { listOf(it.x, it.y) }.toTypedArray()

/** Where people can walk on a map, from its outline in maps.json. */
@JsExport
public class Ground(outline: String) {
    internal val floor = Floor.of(outline)

    public fun isOpen(x: Int, y: Int): Boolean = floor.isOpen(Spot(x, y))
    public fun sees(x1: Int, y1: Int, x2: Int, y2: Int): Boolean = floor.sees(Spot(x1, y1), Spot(x2, y2))

    /** x and y all around everything that can be seen from here. */
    public fun view(x: Int, y: Int, meters: Double, rays: Int): Array<Int> = floor.view(Spot(x, y), meters, rays).flatMap { listOf(it.x, it.y) }.toTypedArray()

    /** x and y of the closest place where somebody can stand. */
    public fun nearest(x: Int, y: Int): Array<Int> = floor.nearest(Spot(x, y)).let { arrayOf(it.x, it.y) }

    /** x and y of every corner of the shortest way around the walls, or null when there is none. */
    public fun way(x1: Int, y1: Int, x2: Int, y2: Int): Array<Int>? = floor.way(Spot(x1, y1), Spot(x2, y2))?.flat()
}

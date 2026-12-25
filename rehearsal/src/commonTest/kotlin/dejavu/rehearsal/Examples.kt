package dejavu.rehearsal

/** A made-up map: four places at the corners of a square of 30 meters, and one halfway along its upper edge. */
internal object Square {
    val A = Spot(0, 0)
    val MIDDLE = Spot(1_500, 0)
    val B = Spot(3_000, 0)
    val C = Spot(3_000, 3_000)
    val D = Spot(0, 3_000)

    val places = listOf(Place("A Site", A), Place("A Long", MIDDLE), Place("B Site", B), Place("C Site", C), Place("D Site", D))

    fun place(spot: Spot) = Place(places.minBy { it.spot.metersTo(spot) }.name, spot)
}

/** Where a player was, second by second. */
internal class Steps(private val start: Spot) {
    private val all = arrayListOf(start)

    fun wait(seconds: Int) = apply { repeat(seconds) { all += all.last() } }

    fun walk(to: Spot, metersPerSecond: Double = 5.0) = apply {
        val from = all.last()
        val meters = from.metersTo(to)
        var walked = metersPerSecond
        while (walked < meters) { all += from.towards(to, walked / meters); walked += metersPerSecond }
        all += to
    }

    fun until(second: Int) = wait(maxOf(0, second + 1 - all.size)).all.take(second + 1)
}

internal fun move(at: Double, vararg corners: Spot, towards: String? = null) = Move(at, Square.place(corners.last()), Way(corners.toList()), towards)
internal fun use(at: Double, ability: String, spot: Spot) = Use(at, Square.place(spot), ability)
internal fun seat(start: Spot, vararg orders: Order, setUp: List<Use> = emptyList()) = Seat("viper", setUp, Square.place(start), orders.toList())

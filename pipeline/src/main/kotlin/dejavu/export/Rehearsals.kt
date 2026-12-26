package dejavu.export

import dejavu.habit.Clip
import dejavu.habit.Film
import dejavu.maps.screenX
import dejavu.maps.screenY
import dejavu.model.Side
import dejavu.rehearsal.Floor
import dejavu.rehearsal.Move
import dejavu.rehearsal.Order
import dejavu.rehearsal.Place
import dejavu.rehearsal.Seat
import dejavu.rehearsal.Spot
import dejavu.rehearsal.Use
import dejavu.rehearsal.Way
import dejavu.rehearse.Deck
import dejavu.rehearse.Decks
import dejavu.rehearse.Expected
import dejavu.rehearse.Takes
import java.util.Collections
import java.util.TreeMap
import kotlin.math.roundToLong

/**
 * What a visitor without four friends plays on the first page, and what they are asked at the end. Picked by hand,
 * because it has to make sense to somebody who has never seen the game.
 *
 * @property rehearsal the evening it belongs to, by its name
 * @property match the earlier match in which the round was played
 * @property ability where will it come from in the match after the rehearsal?
 */
class Opening(val rehearsal: String, val match: String, val round: Int, val ability: String) {
    companion object {
        /** NRG on Haven, two weeks before they met Cloud9 there. */
        val NRG = Opening("2843069-97-haven-defense", "2819700", 11, "poison-cloud")
    }
}

/**
 * Deals the rounds that go with a brief, for five people who play the opponent the evening before.
 *
 * @param wanted which rehearsals to write, by their names
 */
class Rehearsals(
    private val film: Film,
    private val rosters: Rosters,
    private val names: Map<String, String>,
    private val decks: Decks,
    private val dto: (Int) -> MatchDto,
    private val opening: Opening = Opening.NRG,
    private val wanted: (String) -> Boolean,
) {
    private val dealt = Collections.synchronizedMap(TreeMap<String, RehearsalDto>())

    /** Everything that was dealt so far, by its name. */
    val all: Map<String, RehearsalDto> get() = dealt.toMap()

    /** Null as long as nobody has asked for the rehearsal it belongs to. */
    @Volatile
    var solo: SoloDto? = null
        private set

    /**
     * Six rounds of [team] on this side of [map] from before number [match]. Returns their name whether they are wanted
     * or not, and null when there is too little film with the agents they brought last.
     *
     * @param habits what has a number on the brief, and in which rounds it was seen
     */
    fun deal(team: String, map: String, side: Side, match: Int, habits: List<Pair<Expected, SpotDto>>): String? {
        val deck = decks.of(team, map, side, match) ?: return null
        val before = if (match < film.matches.size) film.matches[match].id else "next"
        val name = "$before-$team-$map-${side.name.lowercase()}"
        val shown = habits.filter { (_, spot) -> spot.player to spot.agent in deck.players }
        if (wanted(name)) dealt[name] = deck.deal(shown.map { it.first }, ROUNDS).let { hand -> rehearsal(deck, match, shown, hand.cards.map(deck.film::get), hand.covers) }
        if (name == opening.rehearsal) solo = solo(deck, match, shown)
        return name
    }

    private fun rehearsal(deck: Deck, match: Int, habits: List<Pair<Expected, SpotDto>>, clips: List<Clip>, covers: Double? = null): RehearsalDto {
        val seats = deck.agents.associateWith { agent -> clips.map { decks.seat(it, deck.side, agent) } }
        // The busiest first: whoever has only three friends tonight fills the first three seats.
        val agents = deck.agents.sortedByDescending { seats.getValue(it).sumOf { seat -> seat.setUp.size + seat.uses.size } }
        val matches = clips.map { it.match }.distinct().sorted()
        return RehearsalDto(
            match = if (match < film.matches.size) dto(match) else null, team = deck.team, name = names.getValue(deck.team), map = deck.map, side = deck.side.name.lowercase(), agents = agents,
            habits = habits.map { (_, spot) -> RehearsedHabitDto(rosters.name(spot.player), checkNotNull(spot.agent), spot.what, spot.place, spot.x, spot.y, spot.p, spot.league) },
            film = matches.map { m -> SourceDto(dto(m), names.getValue(film.matches[m].teams.first { it.id != deck.team }.id)) },
            from = deck.film.size, covers = covers?.let(::r3),
            rounds = clips.mapIndexed { i, clip ->
                RehearsedDto(
                    matches.indexOf(clip.match), clip.round.number, clip.round.attackersWon == (deck.side == Side.ATTACK), habits.indices.filter { habits[it].first.isIn(clip) },
                    agents.map { agent -> seat(seats.getValue(agent)[i], player(clip, deck.side, agent)) },
                )
            },
        )
    }

    /** Null when the habit that we want to ask about has no number on the brief. */
    private fun solo(deck: Deck, match: Int, habits: List<Pair<Expected, SpotDto>>): SoloDto? {
        val habit = habits.indexOfFirst { (_, spot) -> spot.what == opening.ability }.takeIf { it >= 0 } ?: return null
        val spot = habits[habit].second
        val clip = deck.film.first { film.matches[it.match].id == opening.match && it.round.number == opening.round }
        val round = rehearsal(deck, match, habits, listOf(clip))
        fun path(slot: Int) = clip.round.players[slot].let { PathDto(it.agent, it.name, halves(checkNotNull(decks.take(clip, slot)).steps, decks.grounds[deck.map].callouts.floor).flatMap { s -> listOf(s.x, s.y) }) }
        val later = film.clips.filter { it.match == match && it.game.map == deck.map && it.round.team(deck.side) == deck.team }
        val answers = later.map { c ->
            val slot = deck.side.slots.first { c.round.players[it].id == spot.player }
            Takes.uses(c.round, slot).lastOrNull { it.time < 0 && it.ability == opening.ability }?.at?.let { PlaceDto(decks.grounds[deck.map].label(it), it.screenX, it.screenY) }
        }
        return SoloDto(
            round, deck.side.slots.map(::path).sortedBy { round.agents.indexOf(it.agent) }, deck.side.other.slots.map(::path),
            habit, checkNotNull(spot.actual), answers,
        )
    }

    /** Every half second, so that nobody cuts through a corner on the way. */
    private fun halves(steps: List<Spot>, floor: Floor?): List<Spot> =
        listOf(steps.first()) + steps.zipWithNext { a, b -> listOf((floor?.walk(a, b) ?: Way(listOf(a, b))).let { it.after(it.meters / 2) }, b) }.flatten()

    private fun player(clip: Clip, side: Side, agent: String): String = side.slots.map { clip.round.players[it] }.first { it.agent == agent }.name

    companion object {
        /** About thirteen minutes, with buy phases in which nobody has to hurry. */
        const val ROUNDS = 6

        fun seat(seat: Seat, player: String) =
            SeatDto(seat.agent, player, seat.start.dto(), seat.setUp.map { order(it, timed = false) }, seat.before.map { it.dto() }, seat.orders.map { order(it, timed = true) }, seat.leftOut)

        private fun Place.dto() = PlaceDto(name, spot.x, spot.y)
        private fun Way.dto() = corners.flatMap { listOf(it.x, it.y) }

        private fun order(order: Order, timed: Boolean): OrderDto {
            val at = if (timed) (order.at * 100).roundToLong() / 100.0 else null
            val (x, y) = order.place.spot
            return when (order) {
                is Use -> OrderDto(at, order.ability, order.place.name, x, y, facing = order.facing)
                is Move -> OrderDto(at, null, order.place.name, x, y, towards = order.towards, way = order.way.dto())
            }
        }
    }
}

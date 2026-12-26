package dejavu.rehearse

import dejavu.habit.Clip
import dejavu.habit.Film
import dejavu.habit.Preview
import dejavu.model.Side
import dejavu.rehearsal.Act
import dejavu.rehearsal.Card
import dejavu.rehearsal.Dealer
import dejavu.rehearsal.Director
import dejavu.rehearsal.Hand
import dejavu.rehearsal.Seat
import dejavu.rehearsal.Take
import dejavu.rehearsal.Voice
import dejavu.rehearsal.spawn
import java.util.concurrent.ConcurrentHashMap

/**
 * One of the numbered habits of a brief: how likely it is in the next match, and how to see it in the rounds on film.
 *
 * @property seen numbers of the rounds that show it, by match
 */
class Expected(val preview: Preview, val habit: Int) {
    val who: String get() = preview.line.who
    val chance: Double get() = preview.forecasts[habit].probability

    private val seen: Map<Int, Set<Int>> = preview.past.associate { line -> line.match to line.numbers.indices.filter { line.shows(habit, it) }.map { line.numbers[it] }.toSet() }

    fun isIn(clip: Clip): Boolean = clip.round.number in seen[clip.match].orEmpty()
}

/** What a team does on one side of a map, ready to be rehearsed: the rounds to choose from. */
class Deck(val team: String, val map: String, val side: Side, val film: List<Clip>, acts: (Clip) -> List<Act>) {
    /** Who played what in the latest of the rounds. */
    val players: List<Pair<String, String>> = film.last().round.players.slice(side.slots).map { it.id to it.agent }

    /** The five agents that every round of the rehearsal needs. */
    val agents: List<String> = players.map { it.second }

    /** Everything the five used in each of the rounds. */
    val acts: List<List<Act>> by lazy { film.map(acts) }

    fun deal(habits: List<Expected>, size: Int): Hand =
        Dealer.deal(film.mapIndexed { i, c -> Card(habits.indices.filter { habits[it].isIn(c) }.toSet(), acts[i]) }, habits.map { it.chance }, size)

    companion object {
        /** Newer matches say more. Three of them are enough to choose from. */
        const val MATCHES = 3

        /** Days. The rounds of a roster that no longer exists help nobody. */
        const val WINDOW = 180

        /** One half of a map. With fewer rounds there is nothing to choose. */
        const val ENOUGH = 12

        fun lineup(clip: Clip, side: Side): List<String> = side.slots.map { clip.round.players[it].agent }
    }
}

/** Finds the rounds that a team can be rehearsed with. */
class Decks(private val film: Film, val grounds: Grounds = Grounds(film), private val voice: Voice = Voice()) {
    private data class Half(val team: String, val map: String, val side: Side)

    private val rounds: Map<Half, List<Clip>> = HashMap<Half, ArrayList<Clip>>().also { by ->
        // A few rounds begin with a player of whom nobody knows where they are.
        for (c in film.clips) for (s in Side.entries) if (s.slots.all { c.round.track.isAlive(0, it) && c.round.track.at(0, it) != null }) by.getOrPut(Half(c.round.team(s), c.game.map, s)) { ArrayList() } += c
    }

    private val acts = ConcurrentHashMap<Pair<Clip, Side>, List<Act>>()
    private val seats = ConcurrentHashMap<Pair<Clip, Int>, Seat>()

    /** The teams that played on this side of [map]. */
    fun teams(map: String, side: Side): List<String> = rounds.keys.filter { it.map == map && it.side == side }.map { it.team }.sorted()

    /**
     * What [team] did on this side of [map] in its last matches before number [match], but only with the five agents it
     * brought last: a lobby keeps its agents, so all rounds of a rehearsal need the same. Null when that is too little.
     */
    fun of(team: String, map: String, side: Side, match: Int): Deck? {
        val past = rounds[Half(team, map, side)].orEmpty().filter { it.match < match && film.daysBetween(it.match, match) <= Deck.WINDOW }
        val last = past.lastOrNull()?.let { Deck.lineup(it, side).toSet() } ?: return null
        val same = past.filter { Deck.lineup(it, side).toSet() == last }
        val matches = same.map { it.match }.distinct().takeLast(Deck.MATCHES)
        return same.filter { it.match in matches }.takeIf { it.size >= Deck.ENOUGH }?.let { Deck(team, map, side, it) { clip -> acts(clip, side) } }
    }

    /** What a player did in one round, around the walls of the map. */
    fun take(clip: Clip, slot: Int): Take? = Takes.of(clip.round, slot, grounds[clip.game.map].callouts.floor)

    /** Everything a side used in one round. */
    fun acts(clip: Clip, side: Side): List<Act> = acts.getOrPut(clip to side) { side.slots.flatMap { Takes.of(clip.round, it)?.acts.orEmpty() } }

    /** What the stand-in for [agent] is told in this round. */
    fun seat(clip: Clip, side: Side, agent: String): Seat {
        val slot = side.slots.first { clip.round.players[it].agent == agent }
        val callouts = grounds[clip.game.map].callouts
        return seats.getOrPut(clip to slot) { Director(callouts, voice).seat(checkNotNull(take(clip, slot)), callouts.places.spawn(side.name.lowercase())) }
    }
}

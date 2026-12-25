package dejavu.feed

import dejavu.model.Cast
import dejavu.model.Game
import dejavu.model.Kill
import dejavu.model.Plant
import dejavu.model.Player
import dejavu.model.Point
import dejavu.model.Round
import dejavu.model.Series
import dejavu.model.Team
import dejavu.model.Track
import dejavu.model.WinType
import java.time.Instant

/** Counts what the reader had to repair, so data quality can be reported instead of assumed. */
class FeedQuality {
    var undoneRounds = 0
    var undoneCasts = 0
    var undoneKills = 0
    var undoneWithoutOriginal = 0
    var castsWithoutAim = 0
    var casts = 0
    var incompleteRounds = 0

    fun add(o: FeedQuality) {
        undoneRounds += o.undoneRounds
        undoneCasts += o.undoneCasts
        undoneKills += o.undoneKills
        undoneWithoutOriginal += o.undoneWithoutOriginal
        castsWithoutAim += o.castsWithoutAim
        casts += o.casts
        incompleteRounds += o.incompleteRounds
    }
}

/**
 * Turns the event feed of one match into rounds.
 *
 * The feed is a log, not a table: officials replay rounds, and GRID then takes events back one by one with a "!" event
 * (`player-!used-ability`, `game-!started-round`, ...). Ignoring those would count utility that, for the match, never
 * happened. So every fact is kept in a draft of its round and an undo removes it again.
 */
class SeriesReader(private val seriesId: String, private val aims: Map<String, Aim>) {
    val quality = FeedQuality()

    private val games = LinkedHashMap<String, GameDraft>()
    private val teamNames = LinkedHashMap<String, String>()
    private var game: GameDraft? = null
    private var round: RoundDraft? = null
    private var valid = true

    fun accept(line: Obj) {
        val time = Instant.parse(line.text("occurredAt") ?: return).toEpochMilli()
        for (event in line.list("events")) accept(time, event)
    }

    private fun accept(time: Long, e: Obj) {
        val state = e.obj("seriesState")
        if (e.flag("includesFullState") && state != null && state.has("valid")) valid = state.flag("valid")
        val live = state?.list("games")?.lastOrNull()
        val target = e.obj("target")
        val targetId = target?.text("id").orEmpty()
        when (val type = e.text("type")) {
            "grid-started-feed" -> { game = null; round = null }
            "series-started-game" -> { openGame(targetId); round = null }
            "series-!started-game" -> { games.remove(targetId); if (game?.id == targetId) { game = null; round = null } }
            "game-started-round" -> startRound(targetId, live)
            "game-!started-round" -> undoRound(targetId)
            "round-ended-freezetime" -> barriersDrop(time, live)
            "round-!ended-freezetime" -> round?.live = null
            "game-ended-round" -> endRound(time, targetId, live)
            "game-!ended-round" -> game?.latest(targetId)?.let { it.end = null; it.won = null; it.winner = null }
            else -> round?.let { play(time, type.orEmpty(), e, targetId, live, it) }
        }
    }

    private fun openGame(id: String): GameDraft = games.getOrPut(id) { GameDraft(id) }.also { game = it }

    private fun startRound(id: String, live: Obj?) {
        val g = if (live != null) openGame(live.text("id").orEmpty()) else game ?: return
        if (live != null) {
            g.describe(live)
            live.list("teams").forEach { t -> t.text("name")?.let { teamNames[t.text("id").orEmpty()] = it } }
        }
        val r = RoundDraft(id)
        live?.let { r.sides(it) }
        g.rounds += r
        round = r
    }

    private fun undoRound(id: String) {
        val g = game ?: return
        val undone = g.latest(id) ?: return
        g.rounds.remove(undone)
        quality.undoneRounds++
        round = g.rounds.lastOrNull()
    }

    private fun barriersDrop(time: Long, live: Obj?) {
        val r = round ?: return
        val g = game ?: return
        r.live = time
        if (live == null) return
        g.describe(live)
        r.sides(live)
        r.loadouts.clear()
        for (team in live.list("teams")) {
            for (p in team.list("players")) {
                if ((p.text("participationStatus") ?: "active") != "active") continue
                r.loadouts += PlayerDraft(
                    team = team.text("id").orEmpty(),
                    player = Player(
                        id = p.text("id").orEmpty(),
                        name = p.text("name").orEmpty(),
                        agent = p.obj("character")?.text("id").orEmpty(),
                        money = p.int("money") ?: 0,
                        loadout = p.int("loadoutValue") ?: 0,
                        items = p.obj("inventory")?.list("items").orEmpty()
                            .filter { (it.int("quantity") ?: 1) > 0 }.mapNotNull { it.text("id") },
                    ),
                )
            }
        }
    }

    private fun endRound(time: Long, id: String, live: Obj?) {
        val r = game?.latest(id) ?: round ?: return
        r.end = time
        val segment = live?.list("segments")?.lastOrNull { it.text("id") == id } ?: return
        for (team in segment.list("teams")) {
            if (team.flag("won")) {
                r.winner = team.text("id")
                r.winType = team.text("winType")
            }
        }
        r.sides(segment)
    }

    private fun play(time: Long, type: String, e: Obj, targetId: String, live: Obj?, r: RoundDraft) {
        val actor = e.obj("actor")
        val actorId = actor?.text("id").orEmpty()
        when (type) {
            "player-used-ability" -> {
                val eye = aims[e.text("id")]
                val at = eye?.at ?: position(actor?.obj("state")?.obj("game"))
                quality.casts++
                if (eye == null) quality.castsWithoutAim++
                if (at != null) r.casts += CastDraft(actorId, time, targetId, at, eye?.look)
            }
            "player-!used-ability" -> undo(r.casts, { quality.undoneCasts++ }) { it.player == actorId && it.ability == targetId }
            "player-killed-player", "player-selfkilled-player", "player-teamkilled-player" -> {
                val kills = actor?.obj("stateDelta")?.obj("round")
                val weapon = kills?.obj("weaponKills") ?: kills?.obj("weaponTeamkills")
                r.lives += LifeDraft(time, actorId, targetId, weapon?.firstKey(), dies = true)
            }
            "player-!killed-player", "player-!selfkilled-player", "player-!teamkilled-player" ->
                undo(r.lives, { quality.undoneKills++ }) { it.dies && it.victim == targetId }
            "player-revived-player" -> r.lives += LifeDraft(time, actorId, targetId, null, dies = false)
            "player-selfrevived-player" -> r.lives += LifeDraft(time, actorId, actorId, null, dies = false)
            "player-completed-plantBomb" -> {
                r.plantAt = position(actor?.obj("state")?.obj("game"))
                r.planter = actorId
                r.plant = time
            }
            "player-!completed-plantBomb" -> r.plant = null
            "team-won-round" -> r.won = time
            "team-!won-round" -> r.won = null
            "player-pickedUp-item" -> if (targetId == OPERATOR) r.operators += OperatorDraft(time, actorId, true)
            "player-dropped-item" -> if (targetId == OPERATOR) r.operators += OperatorDraft(time, actorId, false)
        }
        if (live != null) r.snapshot(time, live)
    }

    private inline fun <T> undo(facts: MutableList<T>, count: () -> Unit, same: (T) -> Boolean) {
        val i = facts.indexOfLast(same)
        if (i < 0) quality.undoneWithoutOriginal++ else { facts.removeAt(i); count() }
    }

    /** The finished match, or null when GRID flagged the series as invalid. */
    fun finish(event: String, scheduledAt: Long): Series? {
        if (!valid) return null
        val done = games.values.mapNotNull { g ->
            // A round can be played twice; the last completed attempt is the one that counted.
            val rounds = g.rounds.mapNotNull { it.complete().also { r -> if (r == null) quality.incompleteRounds++ } }
                .associateBy { it.number }.values.sortedBy { it.number }
            if (rounds.isEmpty()) null else Game(g.id, g.number, g.map, g.patch, rounds)
        }.sortedBy { it.rounds.first().startedAt }
        if (done.isEmpty()) return null
        val playing = done.flatMap { g -> g.rounds.flatMap { listOf(it.attackers, it.defenders) } }.toSet()
        val teams = playing.map { Team(it, teamNames[it].orEmpty()) }
        return Series(seriesId, done.minOf { it.rounds.first().startedAt }.takeIf { it > 0 } ?: scheduledAt, event, teams, done)
    }

    companion object {
        const val OPERATOR = "operator"

        /** Everything the reader looks at. Any other key is skipped while parsing. */
        val KEYS = setOf(
            "occurredAt", "events", "id", "includesFullState", "type", "actor", "target", "state", "stateDelta", "game", "round",
            "weaponKills", "weaponTeamkills", "seriesState", "valid", "games", "sequenceNumber", "map", "name", "titleVersion",
            "teams", "side", "won", "winType", "players", "character", "money", "loadoutValue", "inventory", "items", "quantity",
            "position", "x", "y", "participationStatus", "segments",
        )
        val DICTIONARIES = setOf("weaponKills", "weaponTeamkills")

        fun position(o: Obj?): Point? {
            val p = o?.obj("position") ?: return null
            return Point(p.number("x")?.toFloat() ?: return null, p.number("y")?.toFloat() ?: return null)
        }
    }
}

private class GameDraft(val id: String) {
    var map = ""
    var patch = ""
    var number = 0
    val rounds = ArrayList<RoundDraft>()

    fun describe(state: Obj) {
        state.obj("map")?.text("name")?.let { map = it }
        state.obj("titleVersion")?.text("name")?.let { patch = it }
        state.int("sequenceNumber")?.let { number = it }
    }

    fun latest(roundId: String): RoundDraft? = rounds.lastOrNull { it.id == roundId }
}

private class PlayerDraft(val team: String, val player: Player)
private class CastDraft(val player: String, val time: Long, val ability: String, val at: Point, val look: Point?)
private class LifeDraft(val time: Long, val killer: String, val victim: String, val weapon: String?, val dies: Boolean)
private class OperatorDraft(val time: Long, val player: String, val holds: Boolean)
private class Snapshot(val time: Long, val positions: Map<String, Point>)

private class RoundDraft(val id: String) {
    var live: Long? = null

    /** When it was decided. The feed closes the round seven seconds later. What players do in between is not part of it. */
    var won: Long? = null
    var end: Long? = null
    var plant: Long? = null
    var plantAt: Point? = null
    var planter: String? = null
    var winner: String? = null
    var winType: String? = null
    var attackers: String? = null
    var defenders: String? = null
    val loadouts = ArrayList<PlayerDraft>()
    val casts = ArrayList<CastDraft>()
    val lives = ArrayList<LifeDraft>()
    val operators = ArrayList<OperatorDraft>()
    val snapshots = ArrayList<Snapshot>()

    fun sides(state: Obj) {
        for (t in state.list("teams")) when (t.text("side")) {
            "attacker" -> attackers = t.text("id")
            "defender" -> defenders = t.text("id")
        }
    }

    fun snapshot(time: Long, state: Obj) {
        val last = snapshots.lastOrNull()
        if (last != null && time - last.time < MIN_GAP_MS) return
        val positions = HashMap<String, Point>(16)
        for (t in state.list("teams")) for (p in t.list("players")) {
            SeriesReader.position(p)?.let { positions[p.text("id").orEmpty()] = it }
        }
        if (positions.size >= 6) snapshots += Snapshot(time, positions)
    }

    fun complete(): Round? {
        val t0 = live ?: return null
        val closed = end ?: return null
        val t1 = minOf(won ?: closed, closed)
        val win = winner ?: return null
        val attack = attackers ?: return null
        val defense = defenders ?: return null
        val order = loadouts.filter { it.team == attack } + loadouts.filter { it.team == defense }
        if (order.size != 10 || order.count { it.team == attack } != 5) return null
        val slot = order.withIndex().associate { (i, p) -> p.player.id to i }
        val near = snapshots.filter { it.time - t0 >= -8_000 }
        if (near.size < 4) return null
        fun seconds(t: Long) = (t - t0) / 1000f
        return Round(
            number = id.substringAfterLast('-').toInt(),
            startedAt = t0,
            end = seconds(t1),
            attackers = attack,
            defenders = defense,
            attackersWon = win == attack,
            winType = when (winType) {
                "opponentEliminated" -> WinType.ELIMINATION
                "bombDefused" -> WinType.DEFUSE
                "bombExploded" -> WinType.EXPLOSION
                "timeExpired" -> WinType.TIME
                else -> WinType.OTHER
            },
            plant = plant?.let { t -> plantAt?.let { at -> Plant(seconds(t), at, slot[planter] ?: 0) } },
            players = order.map { it.player },
            casts = casts.filter { it.time <= t1 }.mapNotNull { c -> slot[c.player]?.let { Cast(it, seconds(c.time), c.ability, c.at, c.look) } },
            kills = lives.filter { it.dies && it.time <= t1 }.mapNotNull { k ->
                slot[k.victim]?.let { Kill(seconds(k.time), slot[k.killer] ?: -1, it, k.weapon) }
            },
            track = track(t0, order.map { it.player }, slot, near),
        )
    }

    /** Resamples the irregular snapshots to one position per second, interpolating between neighbors. */
    private fun track(t0: Long, players: List<Player>, slot: Map<String, Int>, near: List<Snapshot>): Track {
        val seconds = SECONDS
        val xy = ShortArray(seconds * 20) { Track.MISSING }
        val sighted = ShortArray(seconds)
        for (p in players.indices) {
            val id = players[p].id
            val known = near.filter { id in it.positions }
            if (known.isEmpty()) continue
            var i = 0
            for (s in 0 until seconds) {
                val t = t0 + (s + Track.FIRST) * 1000L
                while (i < known.size - 1 && known[i + 1].time <= t) i++
                val a = known[i]
                val b = known[(i + 1).coerceAtMost(known.size - 1)]
                val from = a.positions.getValue(id)
                val to = b.positions.getValue(id)
                val f = if (b.time == a.time) 0f else ((t - a.time).toFloat() / (b.time - a.time)).coerceIn(0f, 1f)
                if (minOf(f, 1 - f) * from.distanceTo(to) <= SIGHTED) sighted[s] = (sighted[s].toInt() or (1 shl p)).toShort()
                xy[(s * 10 + p) * 2] = clamp(from.x + (to.x - from.x) * f)
                xy[(s * 10 + p) * 2 + 1] = clamp(from.y + (to.y - from.y) * f)
            }
        }
        val alive = ShortArray(seconds) { ALL_TEN }
        for (l in lives.sortedBy { it.time }) {
            val bit = 1 shl (slot[l.victim] ?: continue)
            for (s in secondsFrom(l.time, t0)) {
                alive[s] = (if (l.dies) alive[s].toInt() and bit.inv() else alive[s].toInt() or bit).toShort()
            }
        }
        val operator = ShortArray(seconds)
        for (p in players.indices) if (SeriesReader.OPERATOR in players[p].items) {
            for (s in 0 until seconds) operator[s] = (operator[s].toInt() or (1 shl p)).toShort()
        }
        for (o in operators.sortedBy { it.time }) {
            val bit = 1 shl (slot[o.player] ?: continue)
            if (o.time < t0) continue // purchases are already part of the loadout
            for (s in secondsFrom(o.time, t0)) {
                operator[s] = (if (o.holds) operator[s].toInt() or bit else operator[s].toInt() and bit.inv()).toShort()
            }
        }
        return Track(seconds, xy, alive, operator, sighted)
    }

    private fun secondsFrom(time: Long, t0: Long): IntRange {
        val first = Math.ceilDiv(time - t0, 1000L).toInt() - Track.FIRST
        return first.coerceIn(0, SECONDS) until SECONDS
    }

    private fun clamp(v: Float): Short = v.coerceIn(-32_000f, 32_000f).toInt().toShort()

    companion object {
        const val LAST_SECOND = 140
        const val SECONDS = LAST_SECOND - Track.FIRST + 1
        const val MIN_GAP_MS = 80

        /** Centimeters. This close to a position in the feed is as good as in it. */
        const val SIGHTED = 25f
        const val ALL_TEN: Short = 0x3FF
    }
}

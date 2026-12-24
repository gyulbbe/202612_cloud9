package dejavu.feed

import dejavu.World
import java.time.Instant

/** Writes the event feed of a made-up match, line by line, in the shape the real one has. */
class Script(private val valid: Boolean = true) {
    val lines = ArrayList<String>()
    private var next = 0

    fun startGame(id: String = "g1", undo: Boolean = false) = apply { event(0, if (undo) "series-!started-game" else "series-started-game", id) }

    /** Round [n] from the buy phase to the end. Seconds in [play] count from the barriers. */
    fun round(n: Int, at: Int, redWon: Boolean = true, how: String = "opponentEliminated", play: Script.(Int) -> Unit = {}) = apply {
        event(at, "game-started-round", "round-$n", state = state())
        barriers(at + 30, n)
        for (t in 1..10) event(at + 30 + t, "player-moved", "", state = state(x = t * 100))
        play(at + 30)
        event(at + 120, "game-ended-round", "round-$n", state = state(segment = """{"id":"round-$n","teams":[{"id":"red","side":"attacker","won":$redWon,"winType":"$how"},{"id":"blue","side":"defender","won":${!redWon},"winType":"$how"}]}"""))
    }

    fun barriers(at: Int, n: Int, undo: Boolean = false) = apply {
        event(at, if (undo) "round-!ended-freezetime" else "round-ended-freezetime", "round-$n", state = if (undo) null else state())
    }

    fun undoRound(n: Int, at: Int) = apply { event(at, "game-!started-round", "round-$n") }

    fun cast(at: Int, player: String, ability: String, x: Int, undo: Boolean = false, id: String = "cast-${next}") = apply {
        event(at, if (undo) "player-!used-ability" else "player-used-ability", ability, player, """"state":{"game":{"position":{"x":$x,"y":5}}}""", id = id)
    }

    fun kill(at: Int, killer: String, victim: String, undo: Boolean = false) = apply {
        event(at, if (undo) "player-!killed-player" else "player-killed-player", victim, killer, """"stateDelta":{"round":{"weaponKills":{"vandal":1}}}""")
    }

    fun revive(at: Int, player: String, by: String) = apply { event(at, if (by == player) "player-selfrevived-player" else "player-revived-player", player, by) }

    fun plant(at: Int, player: String, x: Int, undo: Boolean = false) = apply {
        event(at, if (undo) "player-!completed-plantBomb" else "player-completed-plantBomb", "bomb", player, """"state":{"game":{"position":{"x":$x,"y":5}}}""")
    }

    fun win(at: Int, n: Int, undo: Boolean = false) = apply { event(at, if (undo) "team-!won-round" else "team-won-round", "round-$n", "red") }

    fun item(at: Int, player: String, item: String, up: Boolean) = apply { event(at, if (up) "player-pickedUp-item" else "player-dropped-item", item, player) }

    fun event(at: Int, type: String, target: String, actor: String = "", more: String = "\"state\":{}", state: String? = null, id: String = "e${next}") {
        next++
        val time = Instant.ofEpochSecond(1_700_000_000L + at)
        // The real feed is full of statistics nobody asked for; they must not get in the way.
        lines += """{"occurredAt":"$time","noise":{"deep":[1,[2,{"id":"no"}]]},"events":[{"id":"$id","type":"$type","includesFullState":${state != null},""" +
            """"actor":{"id":"$actor","kills":7,$more},"target":{"id":"$target"}${state?.let { ""","seriesState":$it""" }.orEmpty()}}]}"""
    }

    private fun state(x: Int = 0, segment: String? = null): String {
        val all = World.players("red", "blue")
        fun team(id: String, side: String) = """{"id":"$id","name":"${id.uppercase()}","side":"$side","players":[""" + all.withIndex().filter { (_, p) -> p.id.startsWith(id) }.joinToString { (i, p) ->
            """{"id":"${p.id}","name":"${p.name}","character":{"id":"${p.agent}"},"money":100,"loadoutValue":4000,"position":{"x":${x + i},"y":$i},"inventory":{"items":[{"id":"vandal","quantity":1},{"id":"sheriff","quantity":0}]}}"""
        } + "]}"
        return """{"valid":$valid,"games":[{"id":"g1","sequenceNumber":1,"map":{"name":"${World.MAP}"},"titleVersion":{"name":"11.0"},"teams":[${team("red", "attacker")},${team("blue", "defender")}],"segments":[${segment.orEmpty()}]}]}"""
    }
}

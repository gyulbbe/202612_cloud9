package dejavu.answer

import dejavu.habit.Families
import dejavu.habit.Film
import dejavu.habit.Study
import dejavu.habit.setupSite
import dejavu.model.Side

/**
 * The whole tool on trial: would a coach who read our forecast have won more rounds?
 *
 * Takes every early full-buy attack on a Cypher in the graded matches, looks up what we said about that site, and
 * prices attacking where we expected the setup.
 */
class Advice(film: Film, study: Study) {
    private val fromBrief = ArrayList<Attack>()
    private val keptUpToDate = ArrayList<Attack>()

    init {
        val clips = film.clips.groupBy { it.match }
        study.grade(Families.SETUP_SITE) { p ->
            if (p.pool.key.agent != "cypher") return@grade
            val seen = IntArray(p.pool.habits.size)
            var rounds = 0
            for (clip in clips.getValue(p.line.match)) {
                if (clip.game.map != p.pool.key.map) continue
                val slot = Side.DEFENSE.slots.firstOrNull { clip.round.players[it].id == p.line.who && clip.round.players[it].agent == "cypher" } ?: continue
                val site = setupSite(clip, slot) ?: continue
                val hit = clip.hit
                if (hit != null && clip.round.fullBuy && Tempo.of(hit.time) == Tempo.FAST) {
                    val said = p.forecasts[hit.site]
                    fun attack(expected: Double) = Attack("${clip.game.map}/${hit.site}", clip.game.id, expected >= 0.5, clip.round.attackersWon)
                    fromBrief += attack(said.probability)
                    keptUpToDate += attack(said.afterSeeing(seen[hit.site], rounds).probability)
                }
                if (site >= 0) seen[site]++
                rounds++
            }
        }
    }

    /** Win probability lost by attacking a site where the brief of the evening before gave the setup at least even odds. */
    val eveningBefore: Price? = price(fromBrief)

    /** The same for a coach who also counts the rounds of the match so far. */
    val duringTheMatch: Price? = price(keptUpToDate)
}

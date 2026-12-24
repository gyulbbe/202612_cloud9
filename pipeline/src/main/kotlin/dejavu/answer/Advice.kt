package dejavu.answer

import dejavu.habit.Families
import dejavu.habit.Film
import dejavu.habit.Study
import dejavu.habit.setupSite
import dejavu.model.Side

/**
 * The whole tool on trial: would a coach who read our forecast have won more rounds?
 *
 * Takes every early full-buy attack on a Cypher in the graded matches, looks up what we would have said about that site
 * just before the round, and prices attacking where we expected the setup.
 */
class Advice(film: Film, study: Study) {
    private val informed = ArrayList<Attack>()

    init {
        val clips = film.clips.groupBy { it.match }
        study.grade(Families.SETUP_SITE) { p ->
            if (p.pool.key.agent != "cypher") return@grade
            val seen = IntArray(p.pool.habits.size)
            var rounds = 0
            for (clip in clips.getValue(p.line.match)) {
                if (clip.game.map != p.pool.key.map) continue
                val slot = Side.DEFENCE.slots.firstOrNull { clip.round.players[it].id == p.line.who && clip.round.players[it].agent == "cypher" } ?: continue
                val site = setupSite(clip, slot) ?: continue
                val hit = clip.hit
                if (hit != null && clip.round.fullBuy && Tempo.of(hit.time) == Tempo.FAST) {
                    val expected = p.forecasts[hit.site].afterSeeing(seen[hit.site], rounds).probability
                    synchronized(informed) { informed += Attack("${clip.game.map}/${hit.site}", clip.game.id, expected, clip.round.attackersWon) }
                }
                if (site >= 0) seen[site]++
                rounds++
            }
        }
    }

    /** Win probability lost by attacking a site where we were certain of the setup instead of certain of none. */
    val perCertainty: Price? = price(informed)

    /** The same, for sites where we gave the setup at least even odds. */
    val atEvenOdds: Price? = price(informed.map { Attack(it.stratum, it.game, it.exposure >= 0.5, it.won) })
}

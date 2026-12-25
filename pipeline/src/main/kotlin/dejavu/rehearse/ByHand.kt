package dejavu.rehearse

import dejavu.rehearsal.Callouts
import dejavu.rehearsal.Casting
import dejavu.rehearsal.Script

/**
 * Why nobody could play a round that somebody wrote by hand, one sentence for each line to blame. IntelliJ has already
 * underlined what is too far in a straight line. Here the walls are known as well.
 */
fun Callouts.flaws(round: Script): List<String> {
    val casting = Casting(places, floor)
    return round.parts.flatMap { part -> casting.flaws(part).map { "${round.map}, ${round.side}, ${part.agent}, line ${it.line + 1}: ${it.problem.words}" } }
}

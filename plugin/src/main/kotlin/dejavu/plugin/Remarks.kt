package dejavu.plugin

import com.intellij.openapi.util.TextRange
import dejavu.rehearsal.Casting
import dejavu.rehearsal.Clock
import dejavu.rehearsal.Problem

/** A message and the exact source word or line that explains it. */
internal data class Remark(
    val range: TextRange,
    val words: String,
    val meant: String? = null,
    val word: Word? = null,
)

/** Applies library rules in the order that keeps one mistake from obscuring another. */
internal object Remarks {
    fun forRound(round: WrittenRound): List<Remark> {
        val mapProblem = round.script.noSuchMap(Callouts.names())
        if (mapProblem != null) {
            return listOf(Remark(round.map.range, mapProblem.words, mapProblem.meant, round.map))
        }

        val places = Callouts.places(round.map.text) ?: return emptyList()
        val casting = Casting(places)
        return round.seats.flatMap { seat -> forSeat(casting, seat) }
    }

    private fun forSeat(casting: Casting, seat: WrittenSeat): List<Remark> {
        val invalidTimes = seat.calls.mapNotNull(::invalidTime)
        if (invalidTimes.isNotEmpty()) return invalidTimes
        return casting.flaws(seat.part).mapNotNull { flaw -> forFlaw(seat, flaw.line, flaw.problem) }
    }

    private fun invalidTime(call: Call): Remark? {
        if (!call.hasParameter("clock")) return null
        val word = call.word("clock") ?: return null
        if (Clock.second(word.text) != null) return null
        return Remark(word.range, Clock.never(word.text))
    }

    private fun forFlaw(seat: WrittenSeat, line: Int, problem: Problem): Remark? {
        val source = seat.calls.getOrNull(line)
        return when (problem) {
            is Problem.NoSuchPlace -> source?.word("place")?.let { word ->
                Remark(word.range, problem.words, problem.meant, word)
            }
            is Problem.NoSuchAbility -> source?.word("ability")?.let { word ->
                Remark(word.range, problem.words, problem.meant, word)
            }
            else -> {
                val range = source?.expression?.textRange ?: seat.call.expression.textRange
                Remark(range, problem.words)
            }
        }
    }
}

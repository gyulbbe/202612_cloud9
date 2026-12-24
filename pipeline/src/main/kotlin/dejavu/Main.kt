package dejavu

import dejavu.store.Library
import dejavu.store.Places

fun main(args: Array<String>) {
    val places = Places()
    val library = Library(places)
    when (args.firstOrNull()) {
        "extract" -> {
            val q = library.rebuild(args.drop(1).toSet().ifEmpty { null })
            println(
                "casts ${q.casts} (no aim for ${q.castsWithoutAim}); taken back by the feed: ${q.undoneRounds} rounds, " +
                    "${q.undoneCasts} casts, ${q.undoneKills} kills (${q.undoneWithoutOriginal} without an original); " +
                    "incomplete rounds skipped: ${q.incompleteRounds}",
            )
        }
        "check" -> {
            val all = library.load()
            println("matches ${all.size}, maps ${all.sumOf { it.games.size }}, rounds ${all.sumOf { s -> s.games.sumOf { it.rounds.size } }}")
        }
        else -> println("usage: extract [seriesId...] | check")
    }
}

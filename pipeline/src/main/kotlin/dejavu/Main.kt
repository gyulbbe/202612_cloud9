package dejavu

import dejavu.habit.Edition
import dejavu.habit.Families
import dejavu.habit.Film
import dejavu.habit.Study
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
        "study" -> {
            val film = Film(library.load())
            val editions = Edition.rolling(film)
            println("grading matches from ${java.time.Instant.ofEpochMilli(film.matches[editions.first().learnUntil].startedAt)} on")
            val results = Study(film, editions).run(Families.ALL.filter { args.size < 2 || it.id in args.drop(1) })
            println("%-26s %8s %7s %7s %7s %8s %7s".format("family", "skill", "live-", "live+", "film", "rounds", "calib"))
            for (r in results.sortedByDescending { it.before.skill }) {
                println(
                    "%-26s %7.1f%% %6.1f%% %6.1f%% %6.1f%% %8d %6.1f%%  %s".format(
                        r.family.id, 100 * r.before.skill, 100 * r.liveBaseline.skill, 100 * r.live.skill, 100 * r.film.skill,
                        r.before.rounds / 1000, 100 * r.calibration.error, r.temperaments.values.first(),
                    ),
                )
            }
        }
        "calibration" -> {
            val film = Film(library.load())
            for (r in Study(film).run(Families.ALL.filter { it.id in args.drop(1) })) {
                println(r.family.id)
                r.temperaments.forEach { (k, t) -> println("  %-34s %s".format(k, t)) }
                for ((name, c) in listOf("forecast" to r.calibration, "film" to r.filmCalibration)) {
                    println("  $name")
                    c.bins.forEach { println("    %.1f-%.1f said %5.1f%% was %5.1f%%  rounds %d".format(it.from, it.to, 100 * it.said, 100 * it.was, it.rounds)) }
                }
            }
        }
        else -> println("usage: extract [seriesId...] | check | study [family...] | calibration [family...]")
    }
}

package dejavu

import dejavu.answer.AnswerBook
import dejavu.answer.TellBook
import dejavu.export.Export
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
        "answers" -> {
            val book = AnswerBook(Film(library.load()))
            println("${book.asked} questions asked; * = survives all of them and holds in both halves of the calendar")
            for (a in book.sentinels + book.abilities) {
                val e = a.league.edge
                println(
                    "%-13s %-12s %+6.1f (%+5.1f..%+5.1f)%s halves %s  into %4.1f%% of %4d, away %4.1f%% of %4d  maps±%.0f %s".format(
                        a.subject, a.tempo.label, 100 * e.gain, 100 * e.low, 100 * e.high, if (a.proven) "*" else " ",
                        a.halves.joinToString("/") { h -> h?.let { "%+.0f".format(100 * it.edge.gain) } ?: "?" },
                        100 * a.league.into.rate, a.league.into.rounds, 100 * a.league.away.rate, a.league.away.rounds, 100 * a.betweenMaps,
                        a.byMap.keys.sorted().joinToString(" ") { m -> "$m %+.0f".format(100 * a.on(m).gain) },
                    ),
                )
            }
        }
        "tells" -> {
            val film = Film(library.load())
            val half = film.cut(0.5)
            for (k in listOf(5.0, 10.0, 20.0, 40.0, 80.0, 160.0)) {
                val (all, strong) = TellBook(film, film.cut(0.3), k).grade(film.cut(0.3) until half)
                val (all2, strong2) = TellBook(film, half, k).grade(half until film.matches.size)
                println("steadiness %5.0f tuning %.2f%% (strong %.1f%% of %d) test %.2f%% (strong %.1f%% of %d)".format(
                    k, 100 * all.skill, 100 * strong.skill, strong.rounds, 100 * all2.skill, 100 * strong2.skill, strong2.rounds))
            }
            TellBook(film).tells.values.filter { it.rounds >= 60 }.sortedByDescending { it.information }.take(30).forEach { t ->
                println("%.3f bits n=%4d %-9s %-10s %-14s %-22s %s (base %s)".format(t.information, t.rounds, t.key.map, t.key.agent, t.key.ability,
                    dejavu.maps.Atlas[t.key.map!!].label(t.at), t.sites.joinToString("/") { "%.0f".format(100 * it) }, t.base.joinToString("/") { "%.0f".format(100 * it) }))
            }
        }
        "export" -> {
            val out = places.site
            Export(Film(library.load()), out, places.results).run(everybody = "--all" in args)
            val files = java.nio.file.Files.walk(out).use { w -> w.filter { java.nio.file.Files.isRegularFile(it) }.map { java.nio.file.Files.size(it) }.toList() }
            println("${files.size} files, ${files.sum() / 1_000_000} MB in $out")
        }
        else -> println(
            """
            extract [series id...]   read the feeds into the local cache (everything: about a minute)
            check                    how much is in the cache
            study [family...]        does knowing the player beat assuming they are average?
            calibration [family...]  what we said against what happened, in bins
            answers                  what attacking into utility costs
            tells                    what opening utility says about the site
            export [--all]           write the web app's data and docs/results
            """.trimIndent(),
        )
    }
}

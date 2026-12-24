package dejavu

import dejavu.answer.Answer
import dejavu.answer.AnswerBook
import dejavu.answer.Hunches
import dejavu.answer.Tell
import dejavu.answer.TellBook
import dejavu.export.Export
import dejavu.habit.Edition
import dejavu.habit.Families
import dejavu.habit.Family
import dejavu.habit.Film
import dejavu.habit.Study
import dejavu.maps.Atlas
import dejavu.store.Library
import dejavu.store.Places
import java.nio.file.Files
import java.time.Instant

fun main(args: Array<String>) {
    val command = args.firstOrNull()
    val rest = args.drop(1)
    val library by lazy { Library(Places()) }
    val film by lazy { Film(library.load()) }
    when (command) {
        "extract" -> extract(library, rest)
        "check" -> check(film)
        "study" -> study(film, families(rest))
        "calibration" -> calibration(film, families(rest))
        "answers" -> answers(film)
        "tells" -> tells(film)
        "export" -> export(film, everybody = "--all" in rest)
        else -> println(HELP)
    }
}

private val HELP = """
    extract [series id...]   read the feeds into the local cache (everything: about a minute)
    check                    how much is in the cache
    study [family...]        does knowing the player beat assuming they are average?
    calibration [family...]  what we said against what happened, in bins
    answers                  what attacking into utility costs
    tells                    what opening utility says about the site
    export [--all]           write the web app's data and docs/results
""".trimIndent()

private fun families(ids: List<String>): List<Family> = Families.ALL.filter { ids.isEmpty() || it.id in ids }

private fun extract(library: Library, ids: List<String>) {
    val q = library.rebuild(ids.toSet().ifEmpty { null })
    println("casts ${q.casts} (no aim for ${q.castsWithoutAim})")
    println("taken back by the feed: ${q.undoneRounds} rounds, ${q.undoneCasts} casts, ${q.undoneKills} kills (${q.undoneWithoutOriginal} without an original)")
    println("incomplete rounds skipped: ${q.incompleteRounds}")
}

private fun check(film: Film) = println("matches ${film.matches.size}, maps ${film.matches.sumOf { it.games.size }}, rounds ${film.clips.size}")

private fun study(film: Film, families: List<Family>) {
    val editions = Edition.rolling(film)
    println("grading matches from ${Instant.ofEpochMilli(film.matches[editions.first().learnUntil].startedAt)} on")
    println("%-26s %8s %7s %7s %7s %8s %7s".format("family", "skill", "live-", "live+", "film", "rounds", "calib"))
    for (r in Study(film, editions).run(families).sortedByDescending { it.before.skill }) {
        val skills = listOf(r.before, r.liveBaseline, r.live, r.film).joinToString(" ") { percent(it.skill) }
        println("%-26s %s %7dk %s  %s".format(r.family.id, skills, r.before.rounds / 1000, percent(r.calibration.error), r.temperaments.values.first()))
    }
}

private fun calibration(film: Film, families: List<Family>) {
    for (r in Study(film).run(families)) {
        println(r.family.id)
        r.temperaments.forEach { (group, t) -> println("  %-34s %s".format(group, t)) }
        for ((name, c) in listOf("forecast" to r.calibration, "film" to r.filmCalibration)) {
            println("  $name")
            c.bins.forEach { println("    %.1f-%.1f said %s was %s  rounds %d".format(it.from, it.to, percent(it.said), percent(it.was), it.rounds)) }
        }
    }
}

private fun answers(film: Film) {
    val book = AnswerBook(film)
    println("${book.asked} questions asked; * = survives all of them and holds in both halves of the calendar")
    (book.sentinels + book.abilities).forEach { println(line(it)) }
    println("two hunches on top, priced in the graded matches")
    Hunches(film, Study(film), book).all.forEach { println(line(it)) }
}

private fun line(a: Answer): String {
    val e = a.league.edge
    val halves = a.halves.joinToString("/") { h -> h?.let { points(it.edge.gain) } ?: "?" }
    val maps = a.byMap.keys.sorted().joinToString(" ") { m -> "$m ${points(a.on(m).gain)}" }
    return "%s %-13s %-12s %s (%s to %s) halves %s  into %s of %d, elsewhere %s of %d  %s".format(
        if (a.proven) "*" else " ", a.subject, a.tempo.label, points(e.gain), points(e.low), points(e.high), halves,
        percent(a.league.into.rate), a.league.into.rounds, percent(a.league.away.rate), a.league.away.rounds, maps,
    )
}

/** Tries several degrees of caution on the first half of the calendar and shows how they do on the second. */
private fun tells(film: Film) {
    val start = film.cut(0.3)
    val half = film.cut(0.5)
    for (steadiness in listOf(5.0, 10.0, 20.0, 40.0, 80.0, 160.0)) {
        val (tuning, _) = TellBook(film, start, steadiness).grade(start until half)
        val (test, strong) = TellBook(film, half, steadiness).grade(half until film.matches.size)
        println("steadiness %5.0f: tuning %s, test %s, strong tells %s of %d".format(steadiness, percent(tuning.skill), percent(test.skill), percent(strong.skill), strong.rounds))
    }
    TellBook(film).tells.values.filter { it.rounds >= 60 }.sortedByDescending { it.information }.take(30).forEach { println(line(it)) }
}

private fun line(t: Tell): String = "%.3f bits, %4d rounds  %-9s %-10s %-14s %-22s sites %s, usually %s".format(
    t.information, t.rounds, t.key.map, t.key.agent, t.key.ability, Atlas[checkNotNull(t.key.map)].label(t.at),
    t.sites.joinToString("/", transform = ::percent), t.base.joinToString("/", transform = ::percent),
)

private fun export(film: Film, everybody: Boolean) {
    val places = Places()
    Export(film, places.site, places.results).run(everybody)
    val sizes = Files.walk(places.site).use { all -> all.filter(Files::isRegularFile).map(Files::size).toList() }
    println("${sizes.size} files, ${sizes.sum() / 1_000_000} MB in ${places.site}")
}

private fun percent(p: Double): String = "%5.1f%%".format(100 * p)
private fun points(p: Double): String = "%+.0f".format(100 * p)

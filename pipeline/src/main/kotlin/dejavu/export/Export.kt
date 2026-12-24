package dejavu.export

import dejavu.habit.Edition
import dejavu.habit.Film
import dejavu.store.parMap
import kotlinx.serialization.json.Json
import java.nio.file.Files
import java.nio.file.Path
import java.util.concurrent.CompletableFuture
import java.util.concurrent.ConcurrentSkipListSet

/**
 * Writes everything the web app needs.
 *
 * By default, this covers the matches of our own teams and their opponents, which is also all the public demo contains.
 * `export --all` covers every team, for use on a machine that has the data.
 */
class Export(private val film: Film, private val out: Path, private val results: Path) {
    private val rosters = Rosters(film)
    private val written = ConcurrentSkipListSet<String>()
    private val names = film.matches.flatMap { it.teams }.associate { it.id to it.name.replace(Regex("""\s\(\d+\)$"""), "").trim() }

    fun run(everybody: Boolean) {
        val graded = Edition.rolling(film).first().learnUntil until film.matches.size
        val fixtures = graded.filter { m -> everybody || film.matches[m].teams.any { it.id in HOME } }
        val teams = fixtures.flatMap { m -> film.matches[m].teams.map { it.id } }.toSet() + HOME
        val briefs = CompletableFuture.supplyAsync { Briefs(film, rosters, fixtures.toSet(), teams, ::dto) }
        val record = CompletableFuture.supplyAsync { Record.of(film) { dto(it) } }
        write("maps.json", Maps.of(film))
        teams.toList().parMap { team -> Reels.of(film, rosters, team, ::dto).forEach { write("reel/$team/${it.map}.json", it) } }
        val b = briefs.get()
        val scores = fixtures.parMap { m -> b.fixture(m).also { write("fixture/${it.match.id}.json", it) }.scores() }.flatten()
        teams.toList().parMap { write("upcoming/$it.json", b.upcoming(it)) }
        val r = record.get()
        write("record.json", r)
        Files.createDirectories(results)
        Files.writeString(results.resolve("README.md"), Report(r, scores, HOME, names).markdown())
        write("index.json", IndexDto(HOME, teams.map(::team).sortedByDescending { it.last }, names, fixtures.map(::dto), scores, r.words, r.filmSays))
        // Lets people without the match data copy the demo's aggregates: see web/tools/demo-data.mjs.
        write("files.json", written.toList())
    }

    private fun dto(match: Int): MatchDto = film.matches[match].let { m ->
        MatchDto(m.id, java.time.Instant.ofEpochMilli(m.startedAt).toString().take(10), m.event, m.teams.map { it.id }, m.games.map { it.map })
    }

    private fun team(id: String): TeamDto {
        val matches = film.matches.filter { m -> m.teams.any { it.id == id } }
        return TeamDto(id, names.getValue(id), matches.size, matches.flatMap { m -> m.games.map { it.map } }.distinct().sorted(), dto(film.matches.indexOf(matches.last())).date)
    }

    private inline fun <reified T> write(name: String, value: T) {
        val file = out.resolve(name)
        Files.createDirectories(file.parent)
        Files.writeString(file, JSON.encodeToString(value))
        written += name
    }

    companion object {
        /** Cloud9 and Cloud9 GC. */
        val HOME = listOf("79", "3429")
        private val JSON = Json { explicitNulls = false }
    }
}

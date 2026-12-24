package dejavu.export

import dejavu.habit.Edition
import dejavu.habit.Film
import dejavu.store.parMap
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.nio.file.Files
import java.nio.file.Path
import java.util.concurrent.CompletableFuture
import java.util.concurrent.ConcurrentSkipListSet

@Serializable
class TeamDto(val id: String, val name: String, val matches: Int, val maps: List<String>, val last: String)

@Serializable
class IndexDto(
    /** The teams this tool works for. Everybody else is an opponent. */
    val home: List<String>,
    val teams: List<TeamDto>,
    /** Everybody who shows up in somebody's film. */
    val names: Map<String, String>,
    /** Matches that can be replayed with the brief as it would have been the evening before. */
    val fixtures: List<MatchDto>,
    /** How often our words came true, league-wide. */
    val words: List<WordDto>,
    /** What counting film calls "70 to 80 %", and how often that happened in the next match. */
    val filmSays: BinDto,
)

/**
 * Writes everything the web app needs.
 *
 * By default this covers the matches of our own teams and their opponents, which is also all the public demo contains.
 * `export --all` covers every team, for use on a machine that has the data.
 */
class Export(private val film: Film, private val out: Path) {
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
        fixtures.parMap { write("fixture/${film.matches[it].id}.json", b.fixture(it)) }
        teams.toList().parMap { write("upcoming/$it.json", b.upcoming(it)) }
        val r = record.get()
        write("record.json", r)
        write("index.json", IndexDto(HOME, teams.map(::team).sortedByDescending { it.last }, names, fixtures.map(::dto), r.words, r.filmSays))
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

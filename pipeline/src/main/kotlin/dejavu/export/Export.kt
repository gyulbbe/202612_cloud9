package dejavu.export

import dejavu.habit.Edition
import dejavu.habit.Film
import dejavu.rehearse.Decks
import dejavu.rehearse.Grounds
import dejavu.rehearse.flaws
import dejavu.rounds.WRITTEN
import dejavu.store.parMap
import kotlinx.serialization.json.Json
import java.nio.file.Files
import java.nio.file.Path
import java.util.concurrent.CompletableFuture
import java.util.concurrent.ConcurrentSkipListSet
import kotlin.io.path.extension
import kotlin.io.path.invariantSeparatorsPathString

/**
 * Writes everything the web app needs.
 *
 * By default, this covers the matches of our own teams and their opponents, which is also all the public demo contains.
 * `export --all` covers every team, for use on a machine that has the data.
 */
class Export(private val film: Film, private val out: Path, private val results: Path) {
    private val rosters = Rosters(film)
    private val grounds = Grounds(film)
    private val written = ConcurrentSkipListSet<String>()
    private val names = film.matches.flatMap { it.teams }.associate { it.id to it.name.replace(Regex("""\s\(\d+\)$"""), "").trim() }

    fun run(everybody: Boolean) {
        // The film decides which maps there are. A round that nobody could play must not reach the website.
        val byHand = WRITTEN.filter { it.map in grounds.maps }
        byHand.flatMap { grounds[it.map].callouts.flaws(it) }.let { flaws -> check(flaws.isEmpty()) { flaws.joinToString("\n") } }
        val graded = Edition.rolling(film).first().learnUntil until film.matches.size
        val fixtures = graded.filter { m -> everybody || film.matches[m].teams.any { it.id in HOME } }
        val teams = fixtures.flatMap { m -> film.matches[m].teams.map { it.id } }.toSet() + HOME
        val next = teams.filter { film.daysBetween(rosters.lastMatch(it), film.matches.size) <= Defaults.WINDOW }
        val decks = Decks(film, grounds)
        val rehearsals = Rehearsals(film, rosters, names, decks, ::dto) { everybody || it in IN_PUBLIC }
        val briefs = CompletableFuture.supplyAsync { Briefs(film, rosters, fixtures.toSet(), next.toSet(), grounds, rehearsals, ::dto) }
        val record = CompletableFuture.supplyAsync { Record.of(film, decks) { dto(it) } }
        write("maps.json", Maps.of(grounds))
        teams.toList().parMap { team -> Reels.of(film, rosters, team, ::dto).forEach { write("reel/$team/${it.map}.json", it) } }
        val b = briefs.get()
        val scores = fixtures.parMap { m -> b.fixture(m).also { write("fixture/${it.match.id}.json", it) }.scores() }.flatten()
        val prepared = next.parMap { team -> NextDto(team, b.upcoming(team).also { write("upcoming/$team.json", it) }.numbered().size) }
        rehearsals.all.forEach { (name, rounds) -> write("rehearsal/$name.json", rounds) }
        rehearsals.solo?.let { write("solo.json", it) }
        val r = record.get()
        write("record.json", r)
        Files.createDirectories(results)
        Files.writeString(results.resolve("README.md"), Report(r, scores, HOME, names).markdown())
        val sheets = teams.map(::team).sortedByDescending { it.last }
        val film = sheets.associate { it.id to it.matches }
        write("index.json", IndexDto(HOME, sheets, names, fixtures.map(::dto), prepared.sortedWith(compareBy({ -it.habits }, { -film.getValue(it.team) }, { it.team })), rehearsals.all.keys.toList(), byHand.associate { "${it.map}-${it.side}" to it.text }, scores, r.words, r.filmSays, r.trial))
        // Lets people without the match data copy the demo's aggregates: see web/tools/demo-data.mjs.
        write("files.json", written.toList())
        removeLeftovers()
    }

    /** A team that has not played for half a year loses its page: an old one must not linger next to the new files. */
    private fun removeLeftovers() {
        val files = Files.walk(out).use { all -> all.filter { Files.isRegularFile(it) && it.extension == "json" }.toList() }
        files.filter { out.relativize(it).invariantSeparatorsPathString !in written }.forEach(Files::delete)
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
        /**
         * The rehearsals in the public demo: NRG and Sentinels as Cloud9 met them, and FlyQuest Red for whoever meets them
         * next in Game Changers. Rounds are excerpts of licensed data, so there are only a few of them.
         */
        private val IN_PUBLIC = setOf(
            "2843062-1079-corrode-defense", "2843069-97-haven-defense", "2843069-97-haven-attack",
            "2972883-52324-haven-defense", "next-52324-haven-defense", "next-52324-haven-attack", "next-52324-split-defense",
        )
        private val JSON = Json { explicitNulls = false }
    }
}

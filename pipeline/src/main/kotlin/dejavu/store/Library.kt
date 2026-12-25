package dejavu.store

import com.github.luben.zstd.ZstdInputStream
import com.github.luben.zstd.ZstdOutputStream
import dejavu.feed.FeedQuality
import dejavu.feed.SelectiveJson
import dejavu.feed.SeriesReader
import dejavu.feed.readAims
import dejavu.feed.readLines
import dejavu.model.Cast
import dejavu.model.Game
import dejavu.model.Kill
import dejavu.model.Plant
import dejavu.model.Player
import dejavu.model.Point
import dejavu.model.Round
import dejavu.model.Series
import dejavu.model.Team
import dejavu.model.Track
import dejavu.model.WinType
import java.io.DataInputStream
import java.io.DataOutputStream
import java.nio.ByteBuffer
import java.nio.file.Files
import java.nio.file.Path
import java.time.Instant
import kotlin.io.path.createDirectories
import kotlin.io.path.exists
import kotlin.io.path.fileSize
import kotlin.io.path.listDirectoryEntries
import kotlin.io.path.readLines

/** Where things live. The licensed data stays outside the repository; everything derived goes to an ignored cache. */
class Places(
    root: Path = Path.of("").toAbsolutePath(),
    val data: Path = System.getenv("STL_DATA_DIR")?.let(Path::of) ?: root.resolveSibling("stl-hackathon-2026-grid-starter"),
) {
    val cache: Path = root.resolve("data-cache")
    val rounds: Path = cache.resolve("rounds")
    val site: Path = root.resolve("web/public/data")
    val results: Path = root.resolve("docs/results")

    init {
        require(data.resolve("val/series.csv").exists()) {
            "Hackathon data not found at $data. Clone it next to this repository or set STL_DATA_DIR."
        }
    }
}

/** One line of the dataset's index. */
class Listing(val id: String, val event: String, val scheduledAt: Long, val feed: Path, val supplement: Path?)

fun listSeries(data: Path): List<Listing> {
    val lines = data.resolve("val/series.csv").readLines().filter { it.isNotBlank() }
    val header = splitCsv(lines.first())
    fun List<String>.col(name: String) = getOrNull(header.indexOf(name)).orEmpty()
    return lines.drop(1).map(::splitCsv).map { row ->
        Listing(
            id = row.col("series_id"),
            event = row.col("event"),
            scheduledAt = runCatching { Instant.parse(row.col("scheduled_start")).toEpochMilli() }.getOrDefault(0L),
            feed = data.resolve(row.col("file")),
            supplement = row.col("ability_supplement").ifBlank { null }?.let(data::resolve),
        )
    }
}

internal fun splitCsv(line: String): List<String> {
    val out = ArrayList<String>()
    val field = StringBuilder()
    var quoted = false
    var i = 0
    while (i < line.length) {
        val c = line[i]
        when {
            quoted && c == '"' && line.getOrNull(i + 1) == '"' -> { field.append('"'); i++ }
            c == '"' -> quoted = !quoted
            c == ',' && !quoted -> { out += field.toString(); field.clear() }
            else -> field.append(c)
        }
        i++
    }
    out += field.toString()
    return out
}

/** Reads every feed and keeps the rounds in a compact local cache. */
class Library(private val places: Places) {
    fun rebuild(only: Set<String>? = null): FeedQuality {
        places.rounds.createDirectories()
        val total = FeedQuality()
        val all = listSeries(places.data).filter { only == null || it.id in only }
        val started = System.nanoTime()
        // Longest feeds first keeps all cores busy until the end.
        all.sortedByDescending { it.feed.fileSize() }.parMap { listing ->
            val reader = SeriesReader(listing.id, listing.supplement?.let(::readAims).orEmpty())
            val json = SelectiveJson(SeriesReader.KEYS, SeriesReader.DICTIONARIES)
            readLines(listing.feed) { bytes, length -> reader.accept(json.parse(bytes, length)) }
            reader.finish(listing.event, listing.scheduledAt)?.let { write(it) }
            synchronized(total) { total.add(reader.quality) }
        }
        println("read ${all.size} feeds in ${(System.nanoTime() - started) / 1_000_000_000} s")
        return total
    }

    /** All cached matches in the order they were played. */
    fun load(): List<Series> {
        val cached = places.rounds.takeIf { it.exists() }?.listDirectoryEntries("*.bin").orEmpty()
        check(cached.isNotEmpty()) { "No cached rounds in ${places.rounds}; run `extract` to fill it." }
        return cached.parMap(::read).sortedBy { it.startedAt }
    }

    private fun write(s: Series) {
        val target = places.rounds.resolve("${s.id}.bin")
        val temp = places.rounds.resolve("${s.id}.tmp")
        DataOutputStream(ZstdOutputStream(Files.newOutputStream(temp), 3).buffered(1 shl 16)).use { it.series(s) }
        Files.move(temp, target, java.nio.file.StandardCopyOption.REPLACE_EXISTING)
    }

    private fun read(path: Path): Series =
        DataInputStream(ZstdInputStream(Files.newInputStream(path)).buffered(1 shl 16)).use { it.series() }
}

/** Runs [work] in parallel and keeps the order of the input. Calls may be nested; they share one pool. */
fun <T, R> List<T>.parMap(work: (T) -> R): List<R> =
    if (size < 2) map(work) else parallelStream().map { Box(work(it)) }.toList().map { it.value }

/** Java streams do not accept null results, Kotlin code does. */
private class Box<R>(val value: R)

private const val FORMAT = 3

private fun DataOutputStream.series(s: Series) {
    writeInt(FORMAT)
    writeUTF(s.id); writeLong(s.startedAt); writeUTF(s.event)
    many(s.teams) { writeUTF(it.id); writeUTF(it.name) }
    many(s.games) { g ->
        writeUTF(g.id); writeInt(g.number); writeUTF(g.map); writeUTF(g.patch)
        many(g.rounds) { round(it) }
    }
}

private fun DataInputStream.series(): Series {
    check(readInt() == FORMAT) { "The round cache was written by another version. Run the `extract` command again." }
    return Series(
        id = readUTF(), startedAt = readLong(), event = readUTF(),
        teams = many { Team(readUTF(), readUTF()) },
        games = many { Game(readUTF(), readInt(), readUTF(), readUTF(), many { round() }) },
    )
}

private fun DataOutputStream.round(r: Round) {
    writeInt(r.number); writeLong(r.startedAt); writeFloat(r.end)
    writeUTF(r.attackers); writeUTF(r.defenders); writeBoolean(r.attackersWon); writeByte(r.winType.ordinal)
    writeBoolean(r.plant != null)
    r.plant?.let { writeFloat(it.time); point(it.at); writeByte(it.slot) }
    many(r.players) { p ->
        writeUTF(p.id); writeUTF(p.name); writeUTF(p.agent); writeInt(p.money); writeInt(p.loadout)
        many(p.items) { writeUTF(it) }
    }
    many(r.casts) { c ->
        writeByte(c.slot); writeFloat(c.time); writeUTF(c.ability); point(c.at)
        writeBoolean(c.aim != null); c.aim?.let(::point)
    }
    many(r.kills) { k -> writeFloat(k.time); writeByte(k.killer); writeByte(k.victim); writeUTF(k.weapon.orEmpty()) }
    val (xy, alive, operator) = r.track.raw()
    writeInt(r.track.seconds)
    for (a in listOf(xy, alive, operator)) {
        val bytes = ByteBuffer.allocate(a.size * 2)
        bytes.asShortBuffer().put(a)
        write(bytes.array())
    }
}

private fun DataInputStream.round(): Round {
    val number = readInt(); val startedAt = readLong(); val end = readFloat()
    val attackers = readUTF(); val defenders = readUTF(); val won = readBoolean()
    val winType = WinType.entries[readByte().toInt()]
    val plant = if (readBoolean()) Plant(readFloat(), point(), readByte().toInt()) else null
    val players = many { Player(readUTF().intern(), readUTF().intern(), readUTF().intern(), readInt(), readInt(), many { readUTF().intern() }) }
    val casts = many { Cast(readByte().toInt(), readFloat(), readUTF().intern(), point(), if (readBoolean()) point() else null) }
    val kills = many { Kill(readFloat(), readByte().toInt(), readByte().toInt(), readUTF().ifEmpty { null }?.intern()) }
    val seconds = readInt()
    fun shorts(n: Int): ShortArray {
        val bytes = readNBytes(n * 2)
        return ShortArray(n).also { ByteBuffer.wrap(bytes).asShortBuffer().get(it) }
    }
    val track = Track(seconds, shorts(seconds * 20), shorts(seconds), shorts(seconds))
    return Round(number, startedAt, end, attackers.intern(), defenders.intern(), won, winType, plant, players, casts, kills, track)
}

private inline fun <T> DataOutputStream.many(items: List<T>, one: (T) -> Unit) {
    writeInt(items.size)
    items.forEach(one)
}

private inline fun <T> DataInputStream.many(one: () -> T): List<T> = List(readInt()) { one() }

private fun DataOutputStream.point(p: Point) { writeFloat(p.x); writeFloat(p.y) }
private fun DataInputStream.point() = Point(readFloat(), readFloat())

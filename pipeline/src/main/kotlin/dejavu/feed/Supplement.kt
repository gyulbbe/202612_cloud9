package dejavu.feed

import com.github.luben.zstd.ZstdInputStream
import dejavu.model.Point
import java.nio.file.Files
import java.nio.file.Path
import kotlin.io.path.exists
import kotlin.math.abs
import kotlin.math.hypot

/** Where a player stood and looked at the moment of a cast. */
class Aim(val at: Point, val look: Point?)

/** Feeds a zstd-compressed JSON-lines file to [consume], one line at a time, reusing a single buffer. */
fun readLines(path: Path, consume: (ByteArray, Int) -> Unit) {
    ZstdInputStream(Files.newInputStream(path).buffered(1 shl 16)).use { input ->
        var line = ByteArray(1 shl 18)
        var length = 0
        val chunk = ByteArray(1 shl 16)
        while (true) {
            val n = input.read(chunk)
            if (n < 0) break
            var from = 0
            for (i in 0 until n) {
                if (chunk[i] != '\n'.code.toByte()) continue
                line = line.fitting(length + i - from)
                System.arraycopy(chunk, from, line, length, i - from)
                length += i - from
                if (length > 0) consume(line, length)
                length = 0
                from = i + 1
            }
            line = line.fitting(length + n - from)
            System.arraycopy(chunk, from, line, length, n - from)
            length += n - from
        }
        if (length > 0) consume(line, length)
    }
}

private fun ByteArray.fitting(size: Int): ByteArray = if (size <= this.size) this else copyOf(maxOf(size, this.size * 2))

private val SUPPLEMENT = SelectiveJson(
    setOf("grid_event_id", "quality", "interpolated", "frame_before", "frame_after", "offset_ms", "position", "view", "x", "y"),
)

/** The hackathon's ability supplement, keyed by GRID event id. */
fun readAims(path: Path): Map<String, Aim> {
    if (!path.exists()) return emptyMap()
    val out = HashMap<String, Aim>()
    readLines(path) { bytes, length ->
        val row = SUPPLEMENT.parse(bytes, length)
        val id = row.text("grid_event_id") ?: return@readLines
        // When the frames around a cast are too far apart to interpolate, the nearest real frame is the honest choice.
        val frame = if (row.text("quality") == "gap_exceeded") {
            listOfNotNull(row.obj("frame_before"), row.obj("frame_after")).minByOrNull { abs(it.number("offset_ms") ?: 1e9) }
        } else {
            row.obj("interpolated")
        }
        val at = SeriesReader.position(frame) ?: return@readLines
        val view = frame?.obj("view")
        val vx = view?.number("x")?.toFloat()
        val vy = view?.number("y")?.toFloat()
        // Drop the pitch: only the direction on the map matters for where something was placed.
        val flat = if (vx != null && vy != null) hypot(vx, vy) else 0f
        out[id] = Aim(at, if (flat > 0.05f) Point(vx!! / flat, vy!! / flat) else null)
    }
    return out
}

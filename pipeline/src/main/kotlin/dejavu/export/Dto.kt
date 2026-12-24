package dejavu.export

import kotlinx.serialization.Serializable
import kotlin.math.round

/** What the web app reads. web/src/data/types.ts mirrors these classes. */

@Serializable
class MatchDto(val id: String, val date: String, val event: String, val teams: List<String>, val maps: List<String>)

@Serializable
class PersonDto(val id: String, val name: String)

/**
 * One earlier match: which one, and one character per round.
 * Where a habit belongs to a side of a map, [from] is the number of the first round, so a coach can find it on the VOD.
 */
@Serializable
class TapeDto(val match: Int, val rounds: String, val from: Int? = null)

/** Something that happens at one spot: a trip, a wall, a plant. */
@Serializable
class SpotDto(
    val family: String,
    val player: String,
    val agent: String?,
    /** The ability, or the site for a plant. */
    val what: String,
    val place: String,
    val x: Int,
    val y: Int,
    /** Which way they face, in degrees clockwise from the right of the map, when it is always the same way. */
    val aim: Int? = null,
    val p: Double,
    val league: Double,
    val certainty: Double,
    val rounds: Int,
    val matches: Int,
    /** The percentage a normal report would print. */
    val film: Double,
    val verdict: String,
    val tape: List<TapeDto>,
    /** For matches that have been played: one character per round, 1 when it happened. */
    val actual: String? = null,
    /** Which site the attack goes to once this is seen, league-wide. */
    val tell: TellDto? = null,
)

@Serializable
class TellDto(val sites: List<Double>, val base: List<Double>, val rounds: Int, val bits: Double)

@Serializable
class OptionDto(val label: String, val p: Double, val league: Double, val film: Double)

/** One question with several possible answers. Rounds are written as the index of the option, "." for none of them. */
@Serializable
class ChoiceDto(
    val family: String,
    val player: String,
    val agent: String?,
    val side: String?,
    val options: List<OptionDto>,
    val certainty: Double,
    val rounds: Int,
    val matches: Int,
    val tape: List<TapeDto>,
    val actual: String? = null,
)

@Serializable
class PriceDto(
    val agent: String,
    val gain: Double,
    val low: Double,
    val high: Double,
    val rounds: Int,
    val into: Double,
    val away: Double,
    val proven: Boolean,
)

@Serializable
class SideDto(
    val spots: List<SpotDto>,
    val choices: List<ChoiceDto>,
    /** What the average team does here. Only there when we have nothing to say about this one. */
    val defaults: List<DefaultDto>? = null,
)

@Serializable
class MapBriefDto(
    val map: String,
    /** How many times this line-up was seen on the map before. */
    val played: Int,
    val lineup: List<ChoiceDto>,
    val attack: SideDto,
    val defence: SideDto,
    /** What an early attack into each sentinel's setup costs on this map. */
    val prices: List<PriceDto>,
)

/** Everything we would tell a coach about one team before one match. */
@Serializable
class BriefDto(
    val team: String,
    val players: List<PersonDto>,
    /** The earlier matches that tapes refer to. */
    val film: List<MatchDto>,
    val maps: List<MapBriefDto>,
    val pistols: List<ChoiceDto>,
    val operators: List<ChoiceDto>,
)

@Serializable
class RoundDto(val number: Int, val attackers: Int, val winner: Int, val site: Int? = null, val hitAt: Int? = null)

@Serializable
class GameDto(val map: String, val score: List<Int>, val rounds: List<RoundDto>)

@Serializable
class FixtureDto(val match: MatchDto, val briefs: List<BriefDto>, val games: List<GameDto>)

internal fun r3(v: Double): Double = round(v * 1000) / 1000

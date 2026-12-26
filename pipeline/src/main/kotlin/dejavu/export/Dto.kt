// These classes are written by Kotlin and read by TypeScript, so to the compiler half of them looks unused.
@file:Suppress("unused")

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
class TapeDto(
    val match: Int,
    val rounds: String,
    val from: Int? = null,
    /** For utility: the site each of these rounds was about, "x" for none, as a capital letter when the attackers won. */
    val attack: String? = null,
    /** For numbered habits: the second at which the attack was on that site. */
    val hit: List<Int?>? = null,
    /** For numbered habits: for how many seconds each of these rounds was played. */
    val seconds: List<Int?>? = null,
    /** Whom the player played for, when it was another team. */
    val team: String? = null,
)

/** Something that happens at one spot: a trip, a wall, a plant. */
@Serializable
class SpotDto(
    val family: String,
    val player: String,
    val agent: String?,
    /** Chance that they pick [agent] on this map. Everything else in here is about the rounds in which they did. */
    val pick: Double? = null,
    /** The ability, or the site for a plant. */
    val what: String,
    val place: String,
    val x: Int,
    val y: Int,
    /** Which way they face, in degrees clockwise from the right of the map, when it is always the same way. */
    val aim: Int? = null,
    /** The second at which it usually happens. Negative while the barriers are up. */
    val second: Int? = null,
    val p: Double,
    val league: Double,
    val certainty: Double,
    val rounds: Int,
    val matches: Int,
    /** The percentage a normal report would print. */
    val film: Double,
    /** Days after which film of this kind of habit counts half. */
    val fades: Int,
    /** Where on the brief it goes, see [Kind]. */
    val kind: String,
    val verdict: String,
    val tape: List<TapeDto>,
    /** For matches that have been played: one character per round, 1 when it happened. */
    val actual: String? = null,
    /** Which site the attack goes to once this is seen, league-wide. */
    val tell: TellDto? = null,
    /** What money does to the odds: one shift for each kind of round, in the order of [dejavu.engine.Money]. Not there for plants. */
    val shifts: List<Double>? = null,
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
    /** Chance that they pick [agent] on this map. Null when the question is not tied to one map. */
    val pick: Double? = null,
    val side: String?,
    val options: List<OptionDto>,
    val certainty: Double,
    val rounds: Int,
    val matches: Int,
    val tape: List<TapeDto>,
    val actual: String? = null,
)

/** Something the average team does on this map, for opponents without film. */
@Serializable
class DefaultDto(
    val agent: String,
    /** Share of recent line-ups on this map with the agent. */
    val picked: Double,
    val what: String,
    val place: String,
    val x: Int,
    val y: Int,
    /** Share of rounds in which players on this agent do it. */
    val rate: Double,
    val rounds: Int,
)

@Serializable
class PriceDto(
    /** A sentinel, or one of their abilities. */
    val subject: String,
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
    /** The name of the rounds to rehearse, see [RehearsalDto]. Null when there is too little film to pick them from. */
    val rehearsal: String? = null,
)

@Serializable
class MapBriefDto(
    val map: String,
    /** How many times this line-up was seen on the map before. */
    val played: Int,
    val lineup: List<ChoiceDto>,
    val attack: SideDto,
    val defense: SideDto,
    /** What an early attack costs on this map when it runs into a sentinel's setup, or into one kind of utility. */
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

/** @property money what each team could afford, see [dejavu.engine.Money] */
@Serializable
class RoundDto(val number: Int, val attackers: Int, val winner: Int, val site: Int? = null, val hitAt: Int? = null, val money: List<Int>)

@Serializable
class GameDto(val map: String, val score: List<Int>, val rounds: List<RoundDto>)

@Serializable
class FixtureDto(val match: MatchDto, val briefs: List<BriefDto>, val games: List<GameDto>)

// maps.json

@Serializable
class PlaceDto(val label: String, val x: Int, val y: Int)

@Serializable
class MapDto(
    val id: String,
    val name: String,
    /** x, y, width, height of the drawing in centimeters. */
    val box: List<Int>,
    val sites: List<PlaceDto>,
    val callouts: List<PlaceDto>,
    /** SVG paths from "somebody has been here" to "everybody runs through here". */
    val floor: List<String>,
    val rounds: Int,
)

// reel/<team>/<map>.json

/** Counts per square meter, written as columns because that compresses best. */
@Serializable
class CellsDto(
    /** Index into [ReelDto.matches]. */
    val match: List<Int>,
    /** 0 = attack, 1 = defense. */
    val side: List<Int>,
    /** Index into [ReelDto.players]. */
    val player: List<Int>,
    /** Index into [ReelDto.names]: an ability or a weapon. */
    val what: List<Int>,
    /** 0 = up to 15 s, 1 = up to 40 s, 2 = later. For the Operator, the first one ends at 20 s. */
    val band: List<Int>,
    val x: List<Int>,
    val y: List<Int>,
    val n: List<Int>,
)

/** What one team did on one map, counted per square meter: the picture scouting tools draw. */
@Serializable
class ReelDto(
    val team: String,
    val map: String,
    val matches: List<MatchDto>,
    val patches: List<String>,
    val players: List<PersonDto>,
    /** Agent of every player in every match, "" when they did not play. */
    val agents: List<List<String>>,
    /** Rounds per match on attack and on defense. */
    val rounds: List<List<Int>>,
    /** For how many seconds those were played, without the buy phases. */
    val seconds: List<List<Int>>,
    val names: List<String>,
    val casts: CellsDto,
    val kills: CellsDto,
    /** Seconds spent with an Operator in hand. */
    val operator: CellsDto,
)

// rehearsal/<match or "next">-<team>-<map>-<side>.json

/** What a stand-in is told, see [dejavu.rehearsal.Order]. With [what] it is an ability, with a [way] it is a walk. */
@Serializable
class OrderDto(
    /** Seconds into the round. Not there for what is put down before it. */
    val at: Double? = null,
    val what: String? = null,
    val place: String,
    val x: Int,
    val y: Int,
    /** Where the player looked, in degrees clockwise from the right of the map, when it matters for this ability. */
    val facing: Int? = null,
    /** For a few steps within one callout: the next callout on that side. */
    val towards: String? = null,
    /** x and y of every corner, one after the other. */
    val way: List<Int>? = null,
)

/** One stand-in's part in a round. */
@Serializable
class SeatDto(
    val agent: String,
    /** Who really played it. */
    val player: String,
    val start: PlaceDto,
    val setUp: List<OrderDto>,
    /** x and y of every corner of the ways before the round: from where the team comes in to each thing to set up, and then to the start. */
    val before: List<List<Int>>,
    val orders: List<OrderDto>,
    /** How many abilities of the player nobody could have been told in time. */
    val leftOut: Int,
)

@Serializable
class RehearsedDto(
    /** Index into [RehearsalDto.film]. */
    val match: Int,
    val number: Int,
    val won: Boolean,
    /** Which of [RehearsalDto.habits] the round shows. */
    val habits: List<Int>,
    /** In the order of [RehearsalDto.agents]. */
    val seats: List<SeatDto>,
)

@Serializable
class RehearsedHabitDto(val player: String, val agent: String, val what: String, val place: String, val x: Int, val y: Int, val p: Double, val league: Double)

@Serializable
class SourceDto(val match: MatchDto, /** The name of whom they played. */ val against: String)

/** Rounds of one team on one side of a map, for five people who play it the evening before. */
@Serializable
class RehearsalDto(
    /** What it prepares for. Null when that has not been played. */
    val match: MatchDto? = null,
    val team: String,
    val name: String,
    val map: String,
    val side: String,
    /** Five seats, the one with most to do first. */
    val agents: List<String>,
    val habits: List<RehearsedHabitDto>,
    val film: List<SourceDto>,
    /** How many rounds there were to pick from. */
    val from: Int,
    /** Share of everything they used in those that comes up in one of the picked rounds. Not there for rounds picked by hand. */
    val covers: Double? = null,
    val rounds: List<RehearsedDto>,
)

// solo.json

/** Where somebody really was, until they died or the rehearsal of the round is over. */
@Serializable
class PathDto(
    val agent: String,
    val player: String,
    /** x and y at every half second, one after the other. */
    val xy: List<Int>,
)

/** The first page: one round to play alone, and what the same team did in the match after that evening. */
@Serializable
class SoloDto(
    /** With this one round. */
    val rehearsal: RehearsalDto,
    /** The five who are rehearsed, in the order of [RehearsalDto.agents]. */
    val team: List<PathDto>,
    val opponents: List<PathDto>,
    /** The habit that a visitor is asked about, as an index into [RehearsalDto.habits]. */
    val habit: Int,
    /** One character for each round of the match: 1 when it came from the usual place. */
    val seen: String,
    /** Where it came from in each of those rounds. Null when it did not come at all. */
    val answers: List<PlaceDto?>,
)

// record.json

@Serializable
class BinDto(val said: Double, val was: Double, val rounds: Int)

/** How well one kind of tendency carries over to the next match. Skills are shares of the league average's error. */
@Serializable
class FamilyDto(
    val id: String,
    val title: String,
    val skill: Double,
    val live: Double,
    val film: Double,
    /** Half the width of the 95% intervals around [skill] and [film]. */
    val skillWithin: Double,
    val filmWithin: Double,
    val rounds: Int,
    val error: Double,
    val bins: List<BinDto>,
    val filmBins: List<BinDto>,
)

@Serializable
class AnswerDto(
    val subject: String,
    val tempo: String,
    val gain: Double,
    val low: Double,
    val high: Double,
    val halves: List<Double?>,
    val into: Double,
    val intoRounds: Int,
    val away: Double,
    val awayRounds: Int,
    val proven: Boolean,
    val maps: Map<String, Double>,
)

/** All habits we would have printed with this [word], or in this part of the brief, and how often they came true. */
@Serializable
class WordDto(
    val word: String,
    val habits: Int,
    val rounds: Int,
    /** The percentage counted from film. */
    val film: Double,
    val said: Double,
    val was: Double,
    val inRange: Double,
)

/** One graded match: how many times the numbered habits should have shown up, and how many times they did. */
@Serializable
class GradeDto(val match: MatchDto, val habits: Int, val expected: Double, val actual: Int)

@Serializable
class TrialDto(val gain: Double, val low: Double, val high: Double, val rounds: Int)

/** The price of attacking into a Cypher setup, had we drawn a line [at] another second or another number of credits. */
@Serializable
class LineDto(val at: Int, val gain: Double, val low: Double, val high: Double, val rounds: Int)

/** The numbered utility habits, had we said that two uses within [meters] of each other are the same thing. */
@Serializable
class RadiusDto(
    val meters: Int,
    /** Share of the league average's error that goes away, for each side's setup utility. */
    val defense: Double,
    val attack: Double,
    val habits: Int,
    val said: Double,
    val was: Double,
)

/** The numbered utility habits in one kind of round. */
@Serializable
class MoneyDto(
    /** See [dejavu.engine.Money]. */
    val money: String,
    val rounds: Int,
    /** What the brief says on average over all rounds. */
    val said: Double,
    /** The same once we know what they can afford. */
    val knowing: Double,
    val was: Double,
)

/** How often a numbered habit came back in the next round after it had been seen, both rounds being full buys. */
@Serializable
class AgainDto(val afterWin: Double, val wins: Int, val afterLoss: Double, val losses: Int)

/** A share of everything a team used, and half the width of its 95% interval. */
@Serializable
class ShareDto(val met: Double, val within: Double)

@Serializable
class StandInsDto(
    val partners: Int,
    /** One number for each share of [PracticeDto.done]. */
    val met: List<Double>,
    /** The smallest of these shares with which they show more than [PracticeSizeDto.best]. Null when nothing is enough. */
    val pass: Double? = null,
)

@Serializable
class PracticeSizeDto(
    val rounds: Int,
    /** A scrim against another team that plays as it always does. */
    val any: ShareDto,
    /** The same against one of the five teams with the most equal agents. */
    val similar: ShareDto,
    /** The best rounds of such a team, played without a mistake. */
    val best: ShareDto,
    /** By how much five stand-ins who do 70% of their orders show more than [similar] and [best]. */
    val overSimilar: ShareDto,
    val overBest: ShareDto,
    val standIns: List<StandInsDto>,
)

/** What becomes of a round when people do exactly what they are told. */
@Serializable
class ListenersDto(
    /** One player in one round is one seat. */
    val seats: Int,
    /** How far somebody who listens is from where the player was, on average over the half minute. */
    val metersOff: Double,
    val walks: Double,
    /** Share of the player's abilities that they are asked for. */
    val asked: Double,
    /** Orders during the round that a person could not do. See [dejavu.rehearsal.Check]. */
    val problems: Int,
    /** Share of the rounds before which at least one of the five needs more time than a buy phase has. */
    val pauses: Double,
)

/**
 * How much of a match somebody had met who practiced for it the day before: which of the abilities that the opponent
 * used in the first half minute of a round had come from the same place before. See [Coverage].
 */
@Serializable
class PracticeDto(
    val matches: Int,
    /** One side of one map in one match. */
    val sides: Int,
    val uses: Int,
    /** Everything the team did in the matches that we deal from: more than that nobody can show. */
    val film: Double,
    val listeners: ListenersDto,
    /** Shares of their orders that stand-ins do. */
    val done: List<Double>,
    val sizes: List<PracticeSizeDto>,
)

@Serializable
class RecordDto(
    val matches: Int,
    val games: Int,
    val rounds: Int,
    val casts: Int,
    val teams: Int,
    val from: String,
    val to: String,
    val gradedFrom: String,
    val gradedMatches: Int,
    val families: List<FamilyDto>,
    /** The numbered habits, by the word next to them. */
    val words: List<WordDto>,
    /** The rest of the brief, by [Kind]. */
    val rest: List<WordDto>,
    val money: List<MoneyDto>,
    val again: AgainDto,
    /** What counting film calls "70 to 80 %" for the same kinds of habits, and how often that happened in the next match. */
    val filmSays: BinDto,
    val grades: List<GradeDto>,
    val asked: Int,
    val answers: List<AnswerDto>,
    /** Advice that would follow from the forecasts, priced like the answers. See [dejavu.answer.Hunches]. */
    val hunches: List<AnswerDto>,
    /** Share of the error of the plain site split that reading the opening utility removes, on unseen matches. */
    val tellSkill: Double,
    /** The price of running into a Cypher setup, had we called something else than 35 seconds "early". */
    val lines: List<LineDto>,
    /** The same, had we called something else a full buy. */
    val buys: List<LineDto>,
    /** The forecasts, had we called something else the same spot. */
    val radii: List<RadiusDto>,
    /** Early attacks where the brief gave a Cypher setup at least even odds, against early attacks elsewhere. */
    val trial: TrialDto,
    /** The same with the forecast kept up to date during the match. */
    val liveTrial: TrialDto,
    /** What a rehearsal shows before the match. */
    val practice: PracticeDto,
)

// index.json

@Serializable
class TeamDto(val id: String, val name: String, val matches: Int, val maps: List<String>, val last: String)

/**
 * What one brief promised for a match that has been played, over all maps and both sides, and what happened.
 * @property film how many earlier matches there were on these maps, all maps together
 * @property habits how many numbered habits the brief had. Some may be on agents that were not picked in the end.
 */
@Serializable
class ScoreDto(val match: String, val team: String, val film: Int, val habits: Int, val expected: Double, val actual: Int)

/** A team whose next match we can prepare for, and how many numbered habits we have on it. */
@Serializable
class NextDto(val team: String, val habits: Int)

@Serializable
class IndexDto(
    /** The teams this tool works for. Everybody else is an opponent. */
    val home: List<String>,
    val teams: List<TeamDto>,
    /** Everybody who shows up in somebody's film. */
    val names: Map<String, String>,
    /** Matches that can be replayed with the brief as it would have been the evening before. */
    val fixtures: List<MatchDto>,
    /** Only teams that have played lately. Most habits first. */
    val next: List<NextDto>,
    /** The names of the rehearsals that come with this export. */
    val rehearsals: List<String>,
    /** Made-up rounds to warm up with, as they go into an address, by the side of a map: "haven-defense". */
    val warmUps: Map<String, String>,
    /** One for every brief of a match that has been played, including those that had nothing to say. */
    val scores: List<ScoreDto>,
    /** How often our words came true, league-wide. */
    val words: List<WordDto>,
    /** What counting film calls "70 to 80 %", and how often that happened in the next match. */
    val filmSays: BinDto,
    /** How the warnings about a site fared. See [RecordDto.trial]. */
    val trial: TrialDto,
)

internal fun r3(v: Double): Double = round(v * 1000) / 1000

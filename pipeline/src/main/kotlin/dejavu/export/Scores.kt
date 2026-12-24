package dejavu.export

/** The numbered habits of a brief, over all maps and both sides. */
fun BriefDto.numbered(): List<SpotDto> = maps.flatMap { it.attack.spots + it.defense.spots }.filter { it.kind == Kind.OWN.id }

/** Holds every brief of a match that has been played to its numbered habits. */
fun FixtureDto.scores(): List<ScoreDto> = briefs.map { brief ->
    val habits = brief.numbered()
    // A habit of an agent the player did not pick never got its chance.
    val tried = habits.mapNotNull { s -> s.actual?.let { s.p to it.replace("-", "") } }
    ScoreDto(match.id, brief.team, brief.maps.sumOf { it.played }, habits.size, r3(tried.sumOf { (p, rounds) -> p * rounds.length }), tried.sumOf { (_, rounds) -> rounds.count { it == '1' } })
}

package dejavu.export

/** Grades the briefs of a match that has been played. Briefs without a single promise are left out: they cannot be right or wrong. */
fun FixtureDto.scores(): List<ScoreDto> = briefs.mapNotNull { brief ->
    // A warning is no promise, and a habit of an agent the player did not pick never got its chance.
    val promises = brief.maps.flatMap { it.attack.spots + it.defense.spots }.filter { it.verdict != "TRAP" }.mapNotNull { s -> s.actual?.let { s.p to it.replace("-", "") } }
    if (promises.isEmpty()) null
    else ScoreDto(match.id, brief.team, r3(promises.sumOf { (p, rounds) -> p * rounds.length }), promises.sumOf { (_, rounds) -> rounds.count { it == '1' } })
}

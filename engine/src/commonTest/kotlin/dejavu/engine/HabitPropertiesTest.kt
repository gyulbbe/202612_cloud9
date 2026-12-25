package dejavu.engine

import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertTrue

class HabitPropertiesTest {
    @Test
    fun forecastStaysBetweenLeagueAndWeightedFilmRate() {
        val random = Random(1701)
        repeat(CASES) { case ->
            val league = probability(random)
            val temperament = temperament(random)
            val history = history(random)
            var weight = 0.0
            var weightedRate = 0.0
            history.forEach { tally ->
                if (tally.rounds > 0) {
                    val worth = HabitModel.worth(tally.rounds, tally.ageDays, temperament)
                    weight += worth
                    weightedRate += worth * tally.seen / tally.rounds
                }
            }
            val filmRate = if (weight == 0.0) league else weightedRate / weight
            val forecast = HabitModel.forecast(league, history, temperament).probability
            val low = minOf(league, filmRate) - TOLERANCE
            val high = maxOf(league, filmRate) + TOLERANCE
            assertTrue(
                forecast in low..high,
                "case=$case league=$league filmRate=$filmRate forecast=$forecast history=$history temperament=$temperament",
            )
        }
    }

    @Test
    fun historyOrderDoesNotChangeTheForecast() {
        val random = Random(1702)
        repeat(CASES) { case ->
            val league = probability(random)
            val temperament = temperament(random)
            val history = history(random)
            val forward = HabitModel.forecast(league, history, temperament).probability
            val shuffledHistory = history.shuffled(random)
            val shuffled = HabitModel.forecast(league, shuffledHistory, temperament).probability
            val difference = forward - shuffled
            assertTrue(
                (if (difference < 0) -difference else difference) <= 1e-12,
                "case=$case forward=$forward shuffled=$shuffled history=$history shuffledHistory=$shuffledHistory temperament=$temperament",
            )
        }
    }

    @Test
    fun makingAllFilmOlderMovesTheForecastTowardTheLeague() {
        val random = Random(1703)
        repeat(CASES) { case ->
            val league = probability(random)
            val temperament = temperament(random)
            val history = history(random)
            val days = listOf(0.0, 1e-9, 1.0, 365.0, 1e6, 1e100)[random.nextInt(6)]
            val older = history.map { MatchTally(it.seen, it.rounds, it.ageDays + days) }
            val before = HabitModel.forecast(league, history, temperament).probability
            val after = HabitModel.forecast(league, older, temperament).probability
            val beforeDistance = before - league
            val afterDistance = after - league
            assertTrue(
                (if (afterDistance < 0) -afterDistance else afterDistance) <=
                    (if (beforeDistance < 0) -beforeDistance else beforeDistance) + TOLERANCE,
                "case=$case league=$league before=$before after=$after days=$days history=$history temperament=$temperament",
            )
        }
    }

    @Test
    fun afterRoundMovesInTheDirectionOfWhatWasSeenForEveryShift() {
        val random = Random(1704)
        repeat(CASES) { case ->
            val forecast = HabitModel.forecast(probability(random), history(random), temperament(random))
            val shift = when (random.nextInt(8)) {
                0 -> -1e100
                1 -> -20.0
                2 -> -1.8
                3 -> 0.0
                4 -> 0.4
                5 -> 20.0
                6 -> 1e100
                else -> random.nextDouble(-10.0, 10.0)
            }
            val yes = forecast.afterRound(true, shift).probability
            val no = forecast.afterRound(false, shift).probability
            assertTrue(
                yes + TOLERANCE >= forecast.probability && no - TOLERANCE <= forecast.probability,
                "case=$case before=${forecast.probability} afterSeen=$yes afterUnseen=$no shift=$shift forecast=$forecast",
            )
        }
    }

    @Test
    fun distributionHasUnitMassAndTheExpectedMean() {
        val random = Random(1705)
        repeat(CASES) { case ->
            val probability = probability(random)
            val certainty = listOf(1e-9, 1e-3, 0.1, 1.0, 100.0, 1e6)[random.nextInt(6)]
            val forecast = Forecast(probability, probability(random), certainty, 0, 0)
            val rounds = random.nextInt(0, 51)
            val distribution = forecast.distribution(rounds)
            val total = distribution.sum()
            val mean = distribution.indices.sumOf { it * distribution[it] }
            assertTrue(
                (total - 1.0 in -TOLERANCE..TOLERANCE) &&
                    (mean - rounds * forecast.probability in -TOLERANCE..TOLERANCE),
                "case=$case rounds=$rounds probability=${forecast.probability} certainty=$certainty total=$total mean=$mean expectedMean=${rounds * forecast.probability}",
            )
        }
    }

    @Test
    fun rangeContainsItsMassAndDoesNotNarrowAsMassGrows() {
        val random = Random(1706)
        repeat(CASES) { case ->
            val probability = probability(random)
            val certainty = listOf(1e-9, 1e-3, 0.1, 1.0, 100.0, 1e6)[random.nextInt(6)]
            val forecast = Forecast(probability, probability(random), certainty, 0, 0)
            val rounds = random.nextInt(0, 51)
            val mass = random.nextDouble()
            val largerMass = mass + random.nextDouble() * (1.0 - mass)
            val distribution = forecast.distribution(rounds)
            val range = forecast.range(rounds, mass)
            val widerRange = forecast.range(rounds, largerMass)
            val held = range.sumOf { distribution[it] }
            assertTrue(
                held + TOLERANCE >= mass && widerRange.last - widerRange.first >= range.last - range.first,
                "case=$case rounds=$rounds probability=${forecast.probability} certainty=$certainty mass=$mass held=$held range=$range largerMass=$largerMass widerRange=$widerRange",
            )
        }
    }

    @Test
    fun printedPercentStaysOnItsVerdictSideOfEveryCutoff() {
        val random = Random(1707)
        repeat(CASES) { case ->
            val forecast = Forecast(probability(random), probability(random), 1.0, 0, 0)
            val staysOnSide = when (forecast.verdict) {
                Verdict.LOCK -> forecast.percent >= 70
                Verdict.LIKELY -> forecast.percent in 50..69
                Verdict.LEAN -> forecast.percent in 30..49
                Verdict.NOISE -> true
            }
            assertTrue(
                staysOnSide,
                "case=$case probability=${forecast.probability} league=${forecast.league} verdict=${forecast.verdict} percent=${forecast.percent}",
            )
        }
    }

    @Test
    fun seeingRoundsAtOnceMatchesRoundByRoundInAnyOrder() {
        val random = Random(1708)
        repeat(CASES) { case ->
            val startingProbability = listOf(0.02, 0.98)[random.nextInt(2)]
                .let { edge -> if (random.nextBoolean()) edge else random.nextDouble(0.02, 0.98) }
            val certainty = random.nextDouble(10.0, 1000.0)
            val initial = Forecast(startingProbability, probability(random), certainty, 0, 0)
            val rounds = random.nextInt(0, 21)
            val seen = List(rounds) { random.nextBoolean() }
            val aggregate = initial.afterSeeing(seen.count { it }, rounds)
            val forward = seen.fold(initial) { forecast, didSee -> forecast.afterRound(didSee) }
            val reverse = seen.asReversed().fold(initial) { forecast, didSee -> forecast.afterRound(didSee) }
            val shuffled = seen.shuffled(random).fold(initial) { forecast, didSee -> forecast.afterRound(didSee) }
            val withinBounds = listOf(aggregate, forward, reverse, shuffled).all { it.probability in 0.005..0.995 }
            val same = listOf(forward, reverse, shuffled).all {
                val difference = aggregate.probability - it.probability
                (if (difference < 0) -difference else difference) <= 1e-12 &&
                    (aggregate.certainty - it.certainty in -1e-12..1e-12)
            }
            assertTrue(
                withinBounds && same,
                "case=$case probability=$startingProbability certainty=$certainty seen=$seen aggregate=$aggregate forward=$forward reverse=$reverse shuffled=$shuffled",
            )
        }
    }

    private fun probability(random: Random): Double = when (random.nextInt(10)) {
        0 -> 0.0
        1 -> 1.0
        2 -> 1e-12
        3 -> 1e-6
        4 -> 0.001
        5 -> 0.5
        6 -> 0.999999
        7 -> 1.0 - 1e-12
        else -> random.nextDouble()
    }

    private fun temperament(random: Random): Temperament {
        val values = listOf(1e-200, 1e-12, 1e-6, 0.01, 1.0, 100.0, 1e12, 1e200)
        return Temperament(values[random.nextInt(values.size)], values[random.nextInt(values.size)], values[random.nextInt(values.size)])
    }

    private fun history(random: Random): List<MatchTally> = List(random.nextInt(0, 13)) {
        val rounds = when (random.nextInt(6)) {
            0 -> 0
            1 -> 1
            2 -> 2
            else -> random.nextInt(3, 10001)
        }
        val seen = if (rounds == 0) 0 else random.nextInt(rounds + 1)
        val ages = listOf(0.0, 1e-12, 1.0, 30.0, 365.0, 1e6, 1e12, 1e100)
        MatchTally(seen, rounds, ages[random.nextInt(ages.size)])
    }

    private companion object {
        const val CASES = 2_000
        const val TOLERANCE = 1e-10
    }
}
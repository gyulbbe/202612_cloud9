package dejavu.answer

import dejavu.World
import dejavu.habit.Film
import dejavu.habit.Study
import dejavu.maps.Atlas
import dejavu.model.Cast
import dejavu.model.Round
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class HunchesTest {
    private val sites = Atlas[World.MAP].sites.map { it.at }

    /** Two teams take turns to defend. The attack goes to the first site and to the second one, back and forth. */
    private fun season(round: (day: Int, defense: String, attacked: Int, lucky: Boolean) -> Round) = Film(
        List(160) { day -> World.series(day, List(8) { n -> round(day, if (n < 4) "blue" else "red", n % 2, (day + n / 2) % 4 == 0) }) },
    )

    private fun hunches(film: Film) = Hunches(film, Study(film), AnswerBook(film)).all.associateBy { it.subject }

    @Test
    fun findsTheSiteTheyLeaveOpen() {
        // Blue never stands on the first site and red never on the second, and there they lose three rounds in four.
        val film = season { _, defense, attacked, lucky ->
            val open = if (defense == "blue") 0 else 1
            World.round(
                attack = if (defense == "blue") "red" else "blue", defense = defense, attackersWon = if (attacked == open) !lucky else lucky,
                track = World.still { slot -> sites[if (slot < 5) attacked else if (slot == 5) 2 else 1 - open] },
            )
        }
        val hunch = hunches(film).getValue(Hunches.THIN)
        assertTrue(hunch.league.edge.gain in 0.45..0.55, "was ${hunch.league.edge.gain}")
        assertTrue(hunch.proven)
    }

    @Test
    fun findsTheSiteThatFallsWhileTheUtilityIsUp() {
        // Every other day the trip is on the last site. That does nothing for it, but the first site falls more often.
        val film = season { day, defense, attacked, lucky ->
            val trip = if (day % 2 == 0) 2 else 1
            World.round(
                attack = if (defense == "blue") "red" else "blue", defense = defense, attackersWon = if (attacked == 0 && trip == 2) !lucky else lucky,
                casts = List(2) { Cast(5, -10f, "trapwire", sites[trip], null) }, track = World.still { slot -> sites[if (slot < 5) attacked else 2] },
            )
        }
        val hunch = hunches(film).getValue(Hunches.BEATEN)
        assertTrue(hunch.league.edge.gain > 0.2, "was ${hunch.league.edge.gain}")
        assertTrue(hunch.league.into.rate > hunch.league.away.rate)
    }

    @Test
    fun hasNoneWhereThereIsNothingToFind() {
        val film = season { _, defense, attacked, lucky ->
            World.round(attack = if (defense == "blue") "red" else "blue", defense = defense, attackersWon = lucky, track = World.still { slot -> sites[if (slot < 5) attacked else slot % 3] })
        }
        assertEquals(emptyMap(), hunches(film))
    }
}

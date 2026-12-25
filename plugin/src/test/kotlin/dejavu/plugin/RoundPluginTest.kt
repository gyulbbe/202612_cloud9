package dejavu.plugin

import com.intellij.codeInsight.daemon.LineMarkerInfo
import com.intellij.psi.util.PsiTreeUtil
import com.intellij.testFramework.fixtures.BasePlatformTestCase
import dejavu.rehearsal.Script
import java.nio.file.Files
import java.nio.file.Path
import org.jetbrains.kotlin.psi.KtCallExpression
import org.jetbrains.kotlin.psi.KtNameReferenceExpression

/** Exercises the editor features against rounds somebody could write by hand. */
class RoundPluginTest : BasePlatformTestCase() {
    fun testAnUnknownMapIsTheOnlyRemarkForThatRound() {
        myFixture.configureByText(
            "Round.kt",
            """import dejavu.rehearsal.defense

                val garage = defense("heven") {
                    seat("viper") {
                        start("C Garag")
                        use("1:20", "snake-btie")
                    }
                }""".trimIndent(),
        )

        assertEquals(
            listOf("heven" to "Nobody knows a map called \"heven\". Did you mean \"haven\"?"),
            pluginRemarks(),
        )
    }

    fun testAWalkThatNobodyCanDoIsUnderlinedAsAWhole() {
        myFixture.configureByText(
            "Round.kt",
            """import dejavu.rehearsal.defense

                val garage = defense("haven") {
                    seat("viper") {
                        start("C Link")
                        walk("1:33", "A Long")
                        use("1:31", "snake-bite")
                    }
                }""".trimIndent(),
        )

        val (where, words) = pluginRemarks().single()
        assertEquals("walk(\"1:33\", \"A Long\")", where)
        assertEquals("Too far: 71 meters in 2 seconds. A person needs about 15.", words)
    }

    fun testARawStringIsReadLikeAnyOther() {
        myFixture.configureByText(
            "Round.kt",
            listOf(
                "import dejavu.rehearsal.defense",
                "",
                "val raw = defense(\"\"\"haven\"\"\") {",
                "    seat(\"viper\") {",
                "        start(\"\"\"C Lnk\"\"\")",
                "    }",
                "}",
            ).joinToString("\n"),
        )

        assertEquals(
            listOf("C Lnk" to "Nobody knows a place called \"C Lnk\" on this map. Did you mean \"C Link\"?"),
            pluginRemarks(),
        )
    }

    fun testAnImpossibleClockSuppressesTheSeatUntilCorrected() {
        myFixture.configureByText(
            "Round.kt",
            """import dejavu.rehearsal.defense

                val garage = defense("haven") {
                    seat("viper") {
                        start("C Garag")
                        use("0:99", "snake-btie")
                    }
                }""".trimIndent(),
        )

        assertEquals(
            listOf("0:99" to "The clock never shows \"0:99\". A round starts at 1:40."),
            pluginRemarks(),
        )
    }

    fun testPlaceAndAbilityRemarksOfferExactCorrections() {
        myFixture.configureByText(
            "Round.kt",
            """import dejavu.rehearsal.defense

                val garage = defense("haven") {
                    seat("viper") {
                        start("C Garag")
                        use("1:20", "snake-b<caret>tie")
                    }
                }""".trimIndent(),
        )

        assertEquals(
            listOf(
                "C Garag" to "Nobody knows a place called \"C Garag\" on this map. Did you mean \"C Garage\"?",
                "snake-btie" to "The voice has no words for \"snake-btie\". Did you mean \"snake-bite\"?",
            ),
            pluginRemarks(),
        )
        val fix = myFixture.availableIntentions.firstOrNull { intention -> intention.text == "Replace with \"snake-bite\"" }
        assertNotNull(fix)
        myFixture.launchAction(fix!!)
        assertTrue(myFixture.file.text.contains("use(\"1:20\", \"snake-bite\")"))
    }

    fun testGuttersAndRoutesDescribeBothRehearsals() {
        myFixture.configureByText(
            "Round.kt",
            """import dejavu.rehearsal.defense

                val garage = defense(map = "haven") {
                    seat(agent = "viper") {
                        start(place = "C Link")
                    }
                }""".trimIndent(),
        )
        val source = myFixture.file.text
        val markers = lineMarkers()
        assertEquals(2, markers.size)
        assertEquals(
            setOf("Play as viper", "Show everybody's codes"),
            markers.map { marker -> marker.lineMarkerTooltip }.toSet(),
        )
        assertEquals(
            listOf(source.lastIndexOf("defense"), source.indexOf("seat")).sorted(),
            markers.map { marker -> marker.startOffset }.sorted(),
        )
        assertEquals(2, myFixture.findAllGutters().size)
        val script = Script("haven", "defense", listOf(Script.Part("viper", listOf(Script.Line(null, "C Link", null)))))
        assertEquals(
            "https://example.test/#/seat/~haven.defense~viper_.c-link/viper?now=4",
            RoundAddress.create("https://example.test/", script, "viper", 4, true),
        )
        assertEquals(
            "https://example.test/#/rehearse/~haven.defense~viper_.c-link",
            RoundAddress.create("https://example.test/", script, null, null, false),
        )
    }

    fun testCompletionOffersMapsPlacesAndAbilities() {
        myFixture.configureByText(
            "Round.kt",
            """import dejavu.rehearsal.defense

                val garage = defense(map = "<caret>") {
                    seat(agent = "viper") {
                        start(place = "C Link")
                    }
                }""".trimIndent(),
        )
        myFixture.completeBasic()
        assertTrue(myFixture.lookupElementStrings.orEmpty().contains("haven"))
        myFixture.configureByText(
            "Round.kt",
            """import dejavu.rehearsal.defense

                val garage = defense("haven") {
                    seat("viper") {
                        start(place = "<caret>")
                    }
                }""".trimIndent(),
        )
        myFixture.completeBasic()
        assertTrue(myFixture.lookupElementStrings.orEmpty().contains("C Garage"))
        myFixture.configureByText(
            "Round.kt",
            """import dejavu.rehearsal.defense

                val garage = defense("haven") {
                    seat("viper") {
                        use(clock = "1:20", ability = "<caret>")
                    }
                }""".trimIndent(),
        )
        myFixture.completeBasic()
        assertTrue(myFixture.lookupElementStrings.orEmpty().contains("snake-bite"))
    }

    fun testUnsupportedExpressionsStayQuiet() {
        myFixture.configureByText(
            "Round.kt",
            """import dejavu.rehearsal.defense

                val place = "C Link"
                fun ownPlace() = "C Link"

                val garage = defense("haven") {
                    seat("viper") {
                        start(place)
                    }
                    seat("sova") {
                        start("C ${'$'}{"Link"}")
                    }
                    seat("omen") {
                        for (index in 1..2) {
                            walk("1:33", "C Garage")
                        }
                    }
                    seat("killjoy") {
                        start(ownPlace())
                    }
                }""".trimIndent(),
        )

        assertEquals(emptyList<Pair<String, String>>(), pluginRemarks())
        val writtenSeats = PsiTreeUtil.findChildrenOfType(myFixture.file, KtCallExpression::class.java)
            .filter { call -> call.functionName() == "seat" }
            .mapNotNull(WrittenSeat::from)
            .map { seat -> seat.agent.text }
        assertEquals(emptyList<String>(), writtenSeats)
        val markers = lineMarkers()
        assertEquals(
            emptyList<String>(),
            markers.map { marker -> myFixture.file.text.substring(marker.startOffset, marker.endOffset) },
        )
    }

    fun testRoundFilesHaveNoRehearsalProblems() {
        val root = Path.of(System.getProperty("project.root"))
        listOf("HavenAttack.kt", "HavenDefense.kt").forEach { name ->
            myFixture.configureByText(
                name,
                Files.readString(root.resolve("rounds").resolve("src/main/kotlin/dejavu/rounds").resolve(name)),
            )
            assertEquals(name, emptyList<Pair<String, String>>(), pluginRemarks())
        }
    }

    private fun pluginRemarks(): List<Pair<String, String>> {
        val source = myFixture.file.text
        return myFixture.doHighlighting().mapNotNull { info ->
            if (info.toolId != RoundAnnotator::class.java) return@mapNotNull null
            val words = info.description ?: return@mapNotNull null
            source.substring(info.startOffset, info.endOffset) to words
        }
    }

    private fun lineMarkers(): List<LineMarkerInfo<*>> =
        PsiTreeUtil.findChildrenOfType(myFixture.file, KtCallExpression::class.java).mapNotNull { call ->
            val reference = call.calleeExpression as? KtNameReferenceExpression ?: return@mapNotNull null
            RoundLineMarkerProvider().getLineMarkerInfo(reference.firstChild)
        }
}

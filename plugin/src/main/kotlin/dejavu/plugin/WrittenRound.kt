package dejavu.plugin

import com.intellij.openapi.util.TextRange
import com.intellij.psi.PsiElement
import dejavu.rehearsal.Clock
import dejavu.rehearsal.Script
import org.jetbrains.kotlin.psi.KtCallExpression
import org.jetbrains.kotlin.psi.KtExpression
import org.jetbrains.kotlin.psi.KtLambdaExpression
import org.jetbrains.kotlin.psi.KtLiteralStringTemplateEntry
import org.jetbrains.kotlin.psi.KtStringTemplateExpression
import org.jetbrains.kotlin.psi.KtValueArgument

/** A plain quoted value and the source range that gives it meaning. */
internal data class Word(
    val text: String,
    val element: KtStringTemplateExpression,
    val range: TextRange,
) {
    companion object {
        fun from(expression: KtExpression?): Word? {
            val string = expression as? KtStringTemplateExpression ?: return null
            val entry = string.entries.singleOrNull() as? KtLiteralStringTemplateEntry ?: return null
            val quoteSize = if (string.text.startsWith("\"\"\"")) 3 else 1
            val range = TextRange(string.textRange.startOffset + quoteSize, string.textRange.endOffset - quoteSize)
            return Word(entry.text, string, range)
        }
    }
}

/** A recognized DSL call whose arguments are named as Kotlin names them. */
internal class Call private constructor(
    val expression: KtCallExpression,
    val name: String,
) {
    private val parameters = parameterNames.getValue(name)
    private val arguments = expression.valueArguments.mapIndexedNotNull { index, argument ->
        val named = argument.getArgumentName()?.asName?.asString()
        val parameter = named ?: parameters.getOrNull(index) ?: return@mapIndexedNotNull null
        parameter to argument
    }.toMap()

    val isRound: Boolean
        get() = name == "attack" || name == "defense"

    val body: KtLambdaExpression?
        get() = expression.lambdaArguments.singleOrNull()?.getLambdaExpression()
            ?: arguments["write"]?.getArgumentExpression() as? KtLambdaExpression

    operator fun get(parameter: String): String? = word(parameter)?.text

    fun word(parameter: String): Word? = Word.from(arguments[parameter]?.getArgumentExpression())

    fun parameter(argument: KtValueArgument): String? = arguments.entries
        .firstOrNull { entry -> entry.value === argument }
        ?.key

    fun hasParameter(parameter: String): Boolean = parameter in parameters

    fun hasPlainArguments(): Boolean = arguments.all { (parameter, argument) ->
        when {
            parameter == "write" -> argument.getArgumentExpression() is KtLambdaExpression
            parameter !in parameters -> true
            else -> Word.from(argument.getArgumentExpression()) != null
        }
    }

    companion object {
        private val parameterNames = mapOf(
            "attack" to listOf("map", "write"),
            "defense" to listOf("map", "write"),
            "seat" to listOf("agent", "write"),
            "setUp" to listOf("ability", "place"),
            "start" to listOf("place"),
            "walk" to listOf("clock", "place"),
            "use" to listOf("clock", "ability", "place"),
        )

        fun from(expression: KtCallExpression?): Call? {
            expression ?: return null
            val name = expression.functionName() ?: return null
            if (name !in parameterNames) return null
            return Call(expression, name)
        }
    }
}

/** A seat that can be described without evaluating Kotlin code. */
internal class WrittenSeat private constructor(
    val call: Call,
    val agent: Word,
    val calls: List<Call>,
    val part: Script.Part,
) {
    companion object {
        private val lineNames = setOf("setUp", "start", "walk", "use")

        fun from(element: PsiElement): WrittenSeat? {
            val call = Call.from(element as? KtCallExpression) ?: return null
            if (call.name != "seat" || !call.hasPlainArguments()) return null
            val agent = call.word("agent") ?: return null
            val body = call.body ?: return null
            val calls = lineCalls(body) ?: return null
            val lines = calls.map { line ->
                Script.Line(line["clock"]?.let(Clock::second), line["place"], line["ability"])
            }
            return WrittenSeat(call, agent, calls, Script.Part(agent.text, lines))
        }

        private fun lineCalls(body: KtLambdaExpression): List<Call>? {
            val calls = ArrayList<Call>()
            for (statement in body.bodyExpression?.statements.orEmpty()) {
                val call = Call.from(statement as? KtCallExpression) ?: return null
                if (call.name !in lineNames || !call.hasPlainArguments()) return null
                calls.add(call)
            }
            return calls
        }
    }
}

/** A round assembled from literal calls, ready for the rehearsal library. */
internal class WrittenRound private constructor(
    val call: Call,
    val map: Word,
    val side: String,
    val seats: List<WrittenSeat>,
    val complete: Boolean,
) {
    val script: Script
        get() = Script(map.text, side, seats.map(WrittenSeat::part))

    companion object {
        fun from(expression: KtCallExpression): WrittenRound? {
            val call = Call.from(expression) ?: return null
            if (!call.isRound || !call.hasPlainArguments()) return null
            val map = call.word("map") ?: return null
            val statements = call.body?.bodyExpression?.statements.orEmpty()
            val seats = statements.mapNotNull(WrittenSeat::from)
            val complete = statements.isNotEmpty() && seats.size == statements.size &&
                seats.all { seat -> seat.calls.isNotEmpty() }
            return WrittenRound(call, map, call.name, seats, complete)
        }
    }
}

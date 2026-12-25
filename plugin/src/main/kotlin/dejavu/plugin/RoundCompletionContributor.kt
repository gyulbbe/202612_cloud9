package dejavu.plugin

import com.intellij.codeInsight.completion.CompletionContributor
import com.intellij.codeInsight.completion.CompletionParameters
import com.intellij.codeInsight.completion.CompletionProvider
import com.intellij.codeInsight.completion.CompletionResultSet
import com.intellij.codeInsight.completion.CompletionType
import com.intellij.codeInsight.lookup.LookupElementBuilder
import com.intellij.openapi.project.DumbAware
import com.intellij.patterns.PlatformPatterns
import com.intellij.psi.util.PsiTreeUtil
import com.intellij.util.ProcessingContext
import dejavu.rehearsal.Voice
import org.jetbrains.kotlin.psi.KtCallExpression
import org.jetbrains.kotlin.psi.KtStringTemplateExpression
import org.jetbrains.kotlin.psi.KtValueArgument

/** Suggests only the maps, callouts, and recorded abilities a round can use. */
class RoundCompletionContributor : CompletionContributor(), DumbAware {
    init {
        extend(CompletionType.BASIC, PlatformPatterns.psiElement(), CompletionSource())
    }
}

/** Connects completion to the argument name selected by the syntax reader. */
private class CompletionSource : CompletionProvider<CompletionParameters>() {
    override fun addCompletions(
        parameters: CompletionParameters,
        context: ProcessingContext,
        result: CompletionResultSet,
    ) {
        val position = parameters.position
        if (!position.importsRehearsal()) return
        val string = PsiTreeUtil.getParentOfType(position, KtStringTemplateExpression::class.java, false) ?: return
        val argument = string.parent as? KtValueArgument ?: return
        val expression = argument.parent?.parent as? KtCallExpression ?: return
        val call = Call.from(expression) ?: return
        val parameter = call.parameter(argument) ?: return
        val suggestions = suggestions(call, parameter)
        suggestions.forEach { suggestion -> result.addElement(LookupElementBuilder.create(suggestion)) }
    }

    private fun suggestions(call: Call, parameter: String): List<String> = when {
        call.isRound && parameter == "map" -> Callouts.names()
        parameter == "place" -> places(call)
        parameter == "ability" && call.name in setOf("setUp", "use") -> Voice().abilities
        else -> emptyList()
    }

    private fun places(call: Call): List<String> {
        val roundCall = call.expression.enclosingRoundCall() ?: return emptyList()
        val map = Call.from(roundCall)?.get("map") ?: return emptyList()
        return Callouts.places(map).orEmpty().map { place -> place.name }
    }
}

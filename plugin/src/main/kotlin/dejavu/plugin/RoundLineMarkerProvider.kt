package dejavu.plugin

import com.intellij.codeInsight.daemon.LineMarkerInfo
import com.intellij.codeInsight.daemon.LineMarkerProvider
import com.intellij.icons.AllIcons
import com.intellij.openapi.editor.markup.GutterIconRenderer
import com.intellij.openapi.project.DumbAware
import com.intellij.psi.PsiElement
import dejavu.rehearsal.Script
import org.jetbrains.kotlin.psi.KtCallExpression
import org.jetbrains.kotlin.psi.KtNameReferenceExpression

/** Adds rehearsal actions only to rounds and seats written plainly enough to trust. */
class RoundLineMarkerProvider : LineMarkerProvider, DumbAware {
    override fun getLineMarkerInfo(element: PsiElement): LineMarkerInfo<*>? {
        if (element.firstChild != null) return null
        val callee = element.parent as? KtNameReferenceExpression ?: return null
        val call = callee.parent as? KtCallExpression ?: return null
        if (callee.firstChild !== element || call.calleeExpression !== callee || !call.importsRehearsal()) return null
        val roundCall = call.enclosingRoundCall() ?: return null
        val round = WrittenRound.from(roundCall) ?: return null
        val target = target(call, round) ?: return null
        val label = target.label
        return LineMarkerInfo(
            element,
            element.textRange,
            AllIcons.RunConfigurations.TestState.Run,
            { label },
            { _, _ -> RoundPage.open(call.project, target) },
            GutterIconRenderer.Alignment.LEFT,
            { label },
        )
    }

    private fun target(call: KtCallExpression, round: WrittenRound): RunTarget? {
        if (call == round.call.expression) {
            return if (round.complete) RunTarget.All(round.script) else null
        }
        if (call.name() != "seat") return null
        val seat = round.seats.firstOrNull { writtenSeat -> writtenSeat.call.expression == call } ?: return null
        return RunTarget.One(round.script, seat.agent.text)
    }

    private fun KtCallExpression.name(): String? = Call.from(this)?.name
}

/** A rehearsal destination selected by a gutter action. */
internal sealed interface RunTarget {
    val script: Script
    val label: String

    /** Opens the orders spoken to one stand-in. */
    data class One(override val script: Script, val agent: String) : RunTarget {
        override val label: String
            get() = "Play as $agent"
    }

    /** Opens the page with an address for every stand-in. */
    data class All(override val script: Script) : RunTarget {
        override val label: String
            get() = "Show everybody's codes"
    }
}

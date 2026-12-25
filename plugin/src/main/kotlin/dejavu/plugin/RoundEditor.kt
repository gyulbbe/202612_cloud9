package dejavu.plugin

import com.intellij.lang.annotation.AnnotationHolder
import com.intellij.lang.annotation.Annotator
import com.intellij.lang.annotation.HighlightSeverity
import com.intellij.modcommand.ActionContext
import com.intellij.modcommand.ModPsiUpdater
import com.intellij.modcommand.Presentation
import com.intellij.modcommand.PsiUpdateModCommandAction
import com.intellij.openapi.project.DumbAware
import com.intellij.psi.PsiElement
import org.jetbrains.kotlin.psi.KtCallExpression
import org.jetbrains.kotlin.psi.KtPsiFactory
import org.jetbrains.kotlin.psi.KtStringTemplateExpression

/** Shows the rehearsal library's findings directly on the Kotlin round. */
class RoundAnnotator : Annotator, DumbAware {
    override fun annotate(element: PsiElement, holder: AnnotationHolder) {
        val call = element as? KtCallExpression ?: return
        if (!call.importsRehearsal()) return
        val round = WrittenRound.from(call) ?: return
        Remarks.forRound(round).forEach { remark ->
            val annotation = holder.newAnnotation(HighlightSeverity.ERROR, remark.words).range(remark.range)
            val target = remark.word?.element
            if (target != null && remark.meant != null) {
                annotation.withFix(ReplaceNameFix(target, remark.meant))
            }
            annotation.create()
        }
    }
}

/** Makes the library's suggested spelling a single editor action. */
private class ReplaceNameFix(
    element: KtStringTemplateExpression,
    private val replacement: String,
) : PsiUpdateModCommandAction<KtStringTemplateExpression>(element) {
    override fun getFamilyName() = "Correct round name"

    override fun getPresentation(context: ActionContext, element: KtStringTemplateExpression) =
        Presentation.of("Replace with \"$replacement\"")

    override fun invoke(context: ActionContext, element: KtStringTemplateExpression, updater: ModPsiUpdater) {
        val escaped = replacement.replace("\\", "\\\\").replace("\"", "\\\"")
        element.replace(KtPsiFactory(context.project).createExpression("\"$escaped\""))
    }
}

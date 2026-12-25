package dejavu.plugin

import com.intellij.psi.PsiElement
import org.jetbrains.kotlin.psi.KtCallExpression
import org.jetbrains.kotlin.psi.KtFile
import org.jetbrains.kotlin.psi.KtNameReferenceExpression

internal fun KtCallExpression.functionName(): String? =
    (calleeExpression as? KtNameReferenceExpression)?.getReferencedName()

internal fun PsiElement.importsRehearsal(): Boolean {
    val file = containingFile as? KtFile ?: return false
    return file.importDirectives.any { directive ->
        val path = directive.importPath?.pathStr ?: return@any false
        path == "dejavu.rehearsal" || path.startsWith("dejavu.rehearsal.")
    }
}

internal fun PsiElement.enclosingRoundCall(): KtCallExpression? {
    var ancestor: PsiElement? = this
    while (ancestor != null) {
        val call = ancestor as? KtCallExpression
        if (call != null && Call.from(call)?.isRound == true) return call
        ancestor = ancestor.parent
    }
    return null
}

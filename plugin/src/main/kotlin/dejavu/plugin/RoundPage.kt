package dejavu.plugin

import com.intellij.ide.BrowserUtil
import com.intellij.openapi.Disposable
import com.intellij.openapi.components.Service
import com.intellij.openapi.project.Project
import com.intellij.openapi.util.Disposer
import com.intellij.openapi.util.registry.Registry
import com.intellij.openapi.wm.ToolWindow
import com.intellij.openapi.wm.ToolWindowFactory
import com.intellij.openapi.wm.ToolWindowManager
import com.intellij.ui.content.Content
import com.intellij.ui.content.ContentFactory
import com.intellij.ui.jcef.JBCefApp
import com.intellij.ui.jcef.JBCefBrowser
import dejavu.rehearsal.Script
import dejavu.rehearsal.Voice
import java.util.concurrent.atomic.AtomicLong

/** Owns the embedded page for one project. */
@Service(Service.Level.PROJECT)
class RoundPage : Disposable {
    private var browser: JBCefBrowser? = null

    fun content(): Content {
        val page = browser ?: JBCefBrowser().also { browser = it }
        return ContentFactory.getInstance().createContent(page.component, "", false)
    }

    fun show(url: String) {
        browser?.loadURL(url)
    }

    override fun dispose() {
        browser?.let(Disposer::dispose)
        browser = null
    }

    companion object {
        private val clicks = AtomicLong()

        internal fun open(project: Project, target: RunTarget) {
            val seat = target as? RunTarget.One
            val click = if (seat == null) null else clicks.incrementAndGet()
            val embedded = JBCefApp.isSupported()
            val url = RoundAddress.create(site(), target.script, seat?.agent, click, embedded)
            if (!embedded) {
                BrowserUtil.browse(url)
                return
            }
            val window = ToolWindowManager.getInstance(project).getToolWindow("Déjà Vu") ?: return
            window.setAvailable(true)
            window.show { project.getService(RoundPage::class.java).show(url) }
        }

        private fun site(): String = Registry.get("dejavu.site").asString().trimEnd('/')
    }
}

/** Creates the page only after somebody chooses a rehearsal action. */
class RoundToolWindowFactory : ToolWindowFactory {
    override fun shouldBeAvailable(project: Project): Boolean = false

    override fun createToolWindowContent(project: Project, toolWindow: ToolWindow) {
        toolWindow.contentManager.addContent(project.getService(RoundPage::class.java).content())
    }
}

/** Builds the website address that encodes the written round. */
internal object RoundAddress {
    fun create(site: String, script: Script, agent: String?, now: Long?, autoplay: Boolean): String {
        val base = site.trimEnd('/')
        if (agent == null) return "$base/#/rehearse/~${script.text}"
        val query = if (autoplay && now != null) "?now=$now" else ""
        return "$base/#/seat/~${script.only(agent).text}/${Voice.slug(agent)}$query"
    }
}

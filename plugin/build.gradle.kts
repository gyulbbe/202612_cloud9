import org.jetbrains.intellij.platform.gradle.TestFrameworkType
import org.jetbrains.kotlin.gradle.dsl.JvmDefaultMode

plugins {
    alias(libs.plugins.kotlin.jvm)
    id("org.jetbrains.intellij.platform") version "2.20.1"
}

group = "dejavu"
version = "1.0.0"

val ideaHome = providers.gradleProperty("ideaHome").orNull
val localIdeaBuild = ideaHome?.let { home ->
    // On a Mac, the file is inside the app.
    val build = listOf("build.txt", "Contents/Resources/build.txt").map { file("$home/$it") }.first { it.exists() }
    build.readText().substringAfter('-').substringBefore('.').toInt()
}

kotlin {
    jvmToolchain(21)
    compilerOptions {
        jvmDefault = JvmDefaultMode.NO_COMPATIBILITY
    }
}

sourceSets.main {
    resources.srcDir("../pipeline/src/main/resources")
}

repositories {
    mavenCentral()
    intellijPlatform { defaultRepositories() }
}

dependencies {
    implementation("dejavu:rehearsal")
    testImplementation("junit:junit:4.13.2")
    intellijPlatform {
        ideaHome?.let { local(it) } ?: intellijIdea("2026.1.3")
        bundledPlugin("org.jetbrains.kotlin")
        if (localIdeaBuild != null && localIdeaBuild >= 262) {
            // JCEF became a separate bundled plugin in 2026.2, so newer local IDEs need it on the compile classpath.
            bundledPlugin("com.intellij.modules.jcef")
        }
        bundledModule("intellij.libraries.gson")
        testFramework(TestFrameworkType.Platform)
    }
}

configurations.runtimeClasspath {
    exclude(group = "org.jetbrains.kotlin", module = "kotlin-stdlib")
}

tasks.test {
    systemProperty("project.root", rootProject.projectDir.parentFile.absolutePath)
}

intellijPlatform {
    pluginConfiguration {
        ideaVersion {
            sinceBuild = "261"
        }
    }
    pluginVerification {
        ides {
            providers.gradleProperty("ideaHome").orNull?.let { local(file(it)) } ?: current()
        }
    }
}

import kotlinx.kover.gradle.plugin.dsl.KoverProjectExtension

plugins {
    alias(libs.plugins.kotlin.multiplatform) apply false
    alias(libs.plugins.kotlin.jvm) apply false
    alias(libs.plugins.kotlin.serialization) apply false
    alias(libs.plugins.kover)
}

dependencies {
    kover(project(":engine"))
    kover(project(":rehearsal"))
    kover(project(":pipeline"))
}

/** `./gradlew :koverLog :koverVerify` measures how much of the Kotlin code the tests run. */
kover.reports.total.verify.rule {
    minBound(90)
}

// Counting makes the tests several times slower, so they only do it when somebody wants to know.
val measuring = gradle.startParameter.taskNames.any { "kover" in it }
subprojects {
    plugins.withId("org.jetbrains.kotlinx.kover") {
        extensions.configure<KoverProjectExtension> { currentProject.instrumentation.disabledForAll = !measuring }
    }
    tasks.withType<Test>().configureEach {
        // Threads that count in the same place wait for each other: one of them is faster than fifteen.
        if (measuring) systemProperty("java.util.concurrent.ForkJoinPool.common.parallelism", "1")
    }
}

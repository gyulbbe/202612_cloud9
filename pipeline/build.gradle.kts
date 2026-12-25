plugins {
    alias(libs.plugins.kotlin.jvm)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.kover)
    application
}

kotlin {
    jvmToolchain(21)
}

dependencies {
    implementation(project(":engine"))
    implementation(project(":rehearsal"))
    implementation(project(":rounds"))
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.jackson.core)
    implementation(libs.zstd.jni)
    testImplementation(kotlin("test"))
}

application {
    mainClass = "dejavu.MainKt"
    applicationDefaultJvmArgs = listOf(
        "-Xmx10g", "-XX:+UseParallelGC", "-Dfile.encoding=UTF-8", "-Dstdout.encoding=UTF-8",
        // Leave a few cores for the person at the keyboard.
        "-Djava.util.concurrent.ForkJoinPool.common.parallelism=${(Runtime.getRuntime().availableProcessors() - 4).coerceAtLeast(1)}",
    )
}

tasks.named<JavaExec>("run") {
    // `./gradlew :pipeline:run --args="study"` works from the repository root
    workingDir = rootDir
}

tasks.test {
    useJUnitPlatform()
}

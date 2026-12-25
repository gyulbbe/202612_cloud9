import org.jetbrains.kotlin.gradle.targets.js.nodejs.NodeJsEnvSpec
import org.jetbrains.kotlin.gradle.targets.js.nodejs.NodeJsPlugin

plugins {
    alias(libs.plugins.kotlin.multiplatform)
    alias(libs.plugins.kover)
}

/**
 * Turns a round somebody played into one that five friends can play. One implementation, three places:
 *  - the pipeline makes the orders and measures what a rehearsal is worth
 *  - the web app walks people around the map, speaks to them and counts what they did
 *  - the IntelliJ plugin says so when a person could not do what a round file asks for
 */
kotlin {
    jvmToolchain(21)
    explicitApi()

    jvm()

    js {
        outputModuleName = "dejavu-rehearsal"
        nodejs()
        useEsModules()
        binaries.library()
        generateTypeScriptDefinitions()
        compilerOptions {
            target = "es2015"
        }
    }

    sourceSets {
        commonTest.dependencies {
            implementation(kotlin("test"))
        }
    }
}

// Use the Node.js that is already on the machine instead of downloading another one.
plugins.withType<NodeJsPlugin> {
    extensions.configure<NodeJsEnvSpec> { download = false }
}

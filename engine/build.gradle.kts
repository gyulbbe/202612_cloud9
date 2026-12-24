import org.jetbrains.kotlin.gradle.targets.js.nodejs.NodeJsEnvSpec
import org.jetbrains.kotlin.gradle.targets.js.nodejs.NodeJsPlugin

plugins {
    alias(libs.plugins.kotlin.multiplatform)
    alias(libs.plugins.kover)
}

/**
 * The forecasting engine. One implementation, two targets:
 *  - jvm: used by the pipeline to backtest every number we publish
 *  - js:  used by the web app, so the forecast a coach updates live is the code that was backtested
 */
kotlin {
    jvmToolchain(21)
    explicitApi()

    jvm()

    js {
        outputModuleName = "dejavu-engine"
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

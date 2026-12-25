plugins {
    alias(libs.plugins.kotlin.jvm)
}

/** Rounds that somebody wrote by hand, one short file each. The pipeline checks them and puts them on the website. */
kotlin {
    jvmToolchain(21)
}

dependencies {
    api(project(":rehearsal"))
}

rootProject.name = "deja-vu"

pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral()
    }
}

dependencyResolutionManagement {
    repositories {
        mavenCentral()
    }
}

include(":engine", ":rehearsal", ":rounds", ":pipeline")

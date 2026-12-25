pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral()
    }
}

dependencyResolutionManagement {
    versionCatalogs {
        create("libs") {
            from(files("../gradle/libs.versions.toml"))
        }
    }
    repositories {
        mavenCentral()
    }
}

rootProject.name = "dejavu-plugin"

includeBuild("..") {
    dependencySubstitution {
        substitute(module("dejavu:rehearsal")).using(project(":rehearsal"))
    }
}

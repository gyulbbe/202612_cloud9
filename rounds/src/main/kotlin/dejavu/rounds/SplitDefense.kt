package dejavu.rounds

import dejavu.rehearsal.defense

/** Made up, like all the rounds in this folder: something to get used to the voice with. */
val splitDefense = defense("split") {
    seat("viper") {
        setUp("snake-bite", "A Site")
        start("A Rafters")
        walk("1:33", "A Ramps")
        use("1:18", "poison-cloud")
    }
    seat("skye") {
        start("Mid Mail")
        walk("1:34", "Mid Top")
        use("1:20", "trailblazer")
    }
    seat("omen") {
        setUp("dark-cover", "Defender Spawn")
        start("B Site")
        walk("1:32", "B Back")
        use("1:19", "paranoia")
    }
    seat("kay/o") {
        start("B Rafters")
        walk("1:33", "B Tower")
        use("1:18", "zero-point")
    }
    seat("waylay") {
        start("A Site")
        walk("1:33", "A Screens")
        walk("1:18", "A Back")
    }
}

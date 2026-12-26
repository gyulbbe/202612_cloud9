package dejavu.rounds

import dejavu.rehearsal.defense

/** Made up, like all the rounds in this folder: something to get used to the voice with. */
val corrodeDefense = defense("corrode") {
    seat("vyse") {
        setUp("razorvine", "A Site")
        start("A Site")
        walk("1:33", "A Link")
        use("1:20", "arc-rose")
    }
    seat("viper") {
        setUp("snake-bite", "B Site")
        start("B Site")
        walk("1:33", "B Tower")
        use("1:18", "poison-cloud")
    }
    seat("fade") {
        start("Mid Window")
        walk("1:34", "Mid Stairs")
        use("1:20", "haunt")
    }
    seat("omen") {
        setUp("dark-cover", "Defender Spawn")
        start("A Elbow")
        walk("1:32", "A Pocket")
        use("1:19", "paranoia")
    }
    seat("neon") {
        setUp("relay-bolt", "B Link")
        start("B Link")
        walk("1:33", "B Site")
        use("1:18", "fast-lane")
    }
}

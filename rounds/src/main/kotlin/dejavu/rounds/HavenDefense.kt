package dejavu.rounds

import dejavu.rehearsal.defense

/** Made up. Nobody has ever played this round: it is there to get used to the voice before the first real one. */
val havenDefense = defense("haven") {
    seat("killjoy") {
        setUp("turret", "A Site")
        start("A Link")
        walk("1:33", "A Site")
        use("1:20", "nanoswarm")
    }
    seat("viper") {
        setUp("toxic-screen", "B Site")
        start("C Link")
        walk("1:33", "C Garage")
        use("1:18", "snake-bite")
    }
    seat("sova") {
        setUp("owl-drone", "C Site")
        start("C Site")
        walk("1:34", "C Link")
        use("1:20", "recon-bolt")
    }
    seat("omen") {
        setUp("dark-cover", "Defender Spawn")
        start("B Back")
        walk("1:32", "B Site")
        use("1:19", "paranoia")
    }
    seat("neon") {
        setUp("relay-bolt", "A Tower")
        start("A Site")
        walk("1:33", "A Long")
        use("1:18", "fast-lane")
    }
}

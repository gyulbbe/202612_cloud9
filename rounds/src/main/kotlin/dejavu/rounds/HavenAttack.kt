package dejavu.rounds

import dejavu.rehearsal.attack

/** Made up. Nobody has ever played this round: it is there to get used to the voice before the first real one. */
val havenAttack = attack("haven") {
    seat("killjoy") {
        start("Mid Window")
        walk("1:34", "Mid Courtyard")
        use("1:19", "nanoswarm")
    }
    seat("viper") {
        start("A Lobby")
        walk("1:33", "A Long")
        use("1:18", "toxic-screen")
    }
    seat("sova") {
        start("A Lobby")
        use("1:35", "recon-bolt")
        walk("1:32", "A Sewer")
    }
    seat("omen") {
        start("C Lobby")
        walk("1:33", "C Long")
        use("1:18", "dark-cover")
    }
    seat("neon") {
        start("C Lobby")
        walk("1:34", "Mid Window")
        use("1:20", "relay-bolt")
    }
}

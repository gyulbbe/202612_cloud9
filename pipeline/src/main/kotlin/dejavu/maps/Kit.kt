package dejavu.maps

/** What a piece of utility is for. Decides its symbol on the map and how a coach reads it. */
enum class Kind { TRAP, TURRET, CAMERA, WALL, SMOKE, RECON, DAMAGE, FLASH, STUN, MOVE, OTHER }

/**
 * Facts about abilities that the feed does not contain.
 *
 * @property carries how many of it can be out at once, for utility that can be picked up and placed again before the
 *   round starts. Only the last [carries] placements count, because the earlier ones were taken back. 0 = not recallable.
 */
data class Ability(val id: String, val kind: Kind, val carries: Int = 0) {
    val label: String get() = id.split('-').joinToString(" ") { it.replaceFirstChar(Char::uppercase) }
}

object Kit {
    /** Agents whose placed utility anchors a site. */
    val SENTINELS: Map<String, List<String>> = mapOf(
        "cypher" to listOf("trapwire", "spycam", "cyber-cage"),
        "killjoy" to listOf("alarmbot", "turret", "nanoswarm"),
        "vyse" to listOf("shear", "razorvine"),
        "chamber" to listOf("trademark"),
        "deadlock" to listOf("sonic-sensor", "barrier-mesh"),
    )

    private val known: Map<String, Ability> = listOf(
        Ability("trapwire", Kind.TRAP, 2),
        Ability("cyber-cage", Kind.TRAP, 2),
        Ability("spycam", Kind.CAMERA, 1),
        Ability("alarmbot", Kind.TRAP, 1),
        Ability("turret", Kind.TURRET, 1),
        Ability("nanoswarm", Kind.DAMAGE, 2),
        Ability("trademark", Kind.TRAP, 1),
        Ability("sonic-sensor", Kind.TRAP, 2),
        Ability("barrier-mesh", Kind.WALL),
        Ability("gravnet", Kind.STUN),
        Ability("shear", Kind.TRAP, 1),
        Ability("razorvine", Kind.TRAP, 2),
        Ability("arc-rose", Kind.FLASH, 1),
        Ability("toxic-screen", Kind.WALL),
        Ability("poison-cloud", Kind.SMOKE, 1),
        Ability("snake-bite", Kind.DAMAGE),
        Ability("dark-cover", Kind.SMOKE),
        Ability("paranoia", Kind.FLASH),
        Ability("sky-smoke", Kind.SMOKE),
        Ability("incendiary", Kind.DAMAGE),
        Ability("stim-beacon", Kind.OTHER),
        Ability("stars", Kind.SMOKE, 4),
        Ability("nebula-dissipate", Kind.SMOKE),
        Ability("nova-pulse", Kind.STUN),
        Ability("gravity-well", Kind.STUN),
        Ability("ruse", Kind.SMOKE),
        Ability("cove", Kind.SMOKE),
        Ability("high-tide", Kind.WALL),
        Ability("cascade", Kind.WALL),
        Ability("recon-bolt", Kind.RECON),
        Ability("shock-bolt", Kind.DAMAGE),
        Ability("owl-drone", Kind.RECON),
        Ability("haunt", Kind.RECON),
        Ability("prowler", Kind.RECON),
        Ability("seize", Kind.STUN),
        Ability("trailblazer", Kind.RECON),
        Ability("guiding-light", Kind.FLASH),
        Ability("guided-salvo", Kind.DAMAGE),
        Ability("stealth-drone", Kind.RECON),
        Ability("special-delivery", Kind.STUN),
        Ability("fault-line", Kind.STUN),
        Ability("aftershock", Kind.DAMAGE),
        Ability("flashpoint", Kind.FLASH),
        Ability("zero-point", Kind.RECON),
        Ability("flash-drive", Kind.FLASH),
        Ability("frag-ment", Kind.DAMAGE),
        Ability("slow-orb", Kind.STUN),
        Ability("barrier-orb", Kind.WALL),
        Ability("boom-bot", Kind.RECON),
        Ability("paint-shells", Kind.DAMAGE),
        Ability("blast-pack", Kind.MOVE),
        Ability("gatecrash", Kind.MOVE, 1),
        Ability("fakeout", Kind.OTHER),
        Ability("blindside", Kind.FLASH),
        Ability("rendezvous", Kind.MOVE, 1),
        Ability("cloudburst", Kind.SMOKE),
        Ability("updraft", Kind.MOVE),
        Ability("tailwind", Kind.MOVE),
        Ability("relay-bolt", Kind.STUN),
        Ability("fast-lane", Kind.WALL),
        Ability("high-gear", Kind.MOVE),
        Ability("shrouded-step", Kind.MOVE),
        Ability("curveball", Kind.FLASH),
        Ability("blaze", Kind.WALL),
        Ability("hot-hands", Kind.DAMAGE),
        Ability("mosh-pit", Kind.DAMAGE),
        Ability("wingman", Kind.RECON),
        Ability("dizzy", Kind.FLASH),
        Ability("leer", Kind.FLASH),
    ).associateBy { it.id }

    val abilities: Collection<Ability> get() = known.values

    fun ability(id: String): Ability = known[id] ?: Ability(id, Kind.OTHER)

    /** Utility that is in place before anybody sees where the attack goes, so it cannot be a reaction to it. */
    fun isPlacedAhead(id: String): Boolean = ability(id).let { it.carries > 0 && it.kind != Kind.MOVE } || id == "toxic-screen"

    /**
     * Utility that the other side does not get to see before it goes off. It may go along with an attack on one site,
     * but nobody can read it in time.
     */
    fun isHidden(id: String): Boolean = ability(id).kind in setOf(Kind.TRAP, Kind.CAMERA) || id in COVERT

    private val COVERT = setOf("nanoswarm", "arc-rose")

    /** The way the player faces decides where it ends up. Smokes set on a map and traps put on the floor do not care. */
    fun isAimed(id: String): Boolean = id !in UNAIMED

    private val UNAIMED = setOf(
        "trapwire", "alarmbot", "trademark", "sonic-sensor", "shear", "arc-rose", "barrier-orb",
        "dark-cover", "sky-smoke", "stars", "nebula-dissipate", "nova-pulse", "gravity-well", "ruse",
    )

    /** Utility that says something about where a team expects the fight. Movement and self-buffs do not. */
    fun isPositional(id: String): Boolean = ability(id).kind !in setOf(Kind.MOVE, Kind.OTHER)
}

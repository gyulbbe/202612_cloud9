/** What players and coaches call things, agent by agent. The feed only knows ability ids. */
const KITS: Record<string, Record<string, string>> = {
  cypher: { trapwire: 'trip', spycam: 'cam', 'cyber-cage': 'cage' },
  killjoy: { alarmbot: 'alarmbot', turret: 'turret', nanoswarm: 'swarm' },
  chamber: { trademark: 'trap' },
  deadlock: { 'sonic-sensor': 'sensor', 'barrier-mesh': 'mesh', gravnet: 'net' },
  vyse: { shear: 'trap wall', razorvine: 'razorvine', 'arc-rose': 'arc rose' },
  viper: { 'toxic-screen': 'wall', 'poison-cloud': 'orb', 'snake-bite': 'molly' },
  omen: { 'dark-cover': 'smoke', paranoia: 'blind' },
  brimstone: { 'sky-smoke': 'smoke', incendiary: 'molly' },
  astra: { stars: 'star', 'nebula-dissipate': 'smoke', 'nova-pulse': 'pulse', 'gravity-well': 'suck' },
  clove: { ruse: 'smoke' },
  harbor: { cove: 'smoke', 'high-tide': 'wall', cascade: 'wave' },
  sova: { 'recon-bolt': 'dart', 'shock-bolt': 'shock dart', 'owl-drone': 'drone' },
  fade: { haunt: 'haunt', prowler: 'prowler', seize: 'seize' },
  skye: { trailblazer: 'dog', 'guiding-light': 'flash' },
  tejo: { 'guided-salvo': 'missiles', 'stealth-drone': 'drone', 'special-delivery': 'stun' },
  breach: { 'fault-line': 'stun', aftershock: 'aftershock', flashpoint: 'flash' },
  'kay/o': { 'zero-point': 'knife', 'flash-drive': 'flash', 'frag-ment': 'molly' },
  sage: { 'slow-orb': 'slow', 'barrier-orb': 'wall' },
  raze: { 'boom-bot': 'boombot', 'paint-shells': 'nade' },
  yoru: { blindside: 'flash' },
  jett: { cloudburst: 'smoke' },
  neon: { 'relay-bolt': 'stun', 'fast-lane': 'wall' },
  phoenix: { curveball: 'flash', blaze: 'wall', 'hot-hands': 'molly' },
  gekko: { 'mosh-pit': 'molly', wingman: 'wingman', dizzy: 'flash' },
  reyna: { leer: 'leer' },
}
const LINGO = new Map(Object.entries(KITS).flatMap(([agent, kit]) => Object.entries(kit).map(([id, word]) => [id, { agent, word }] as const)))

const AGENTS: Record<string, string> = { 'kay/o': 'KAY/O', killjoy: 'Killjoy' }

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const agentName = (id: string | undefined) => (id ? (AGENTS[id] ?? capital(id)) : '')
export const abilityLingo = (id: string) => LINGO.get(id)?.word ?? id.replaceAll('-', ' ')
/** Three agents bring a stun, so away from its agent an ability needs a full name: "Breach stun". */
export const abilityName = (id: string) => (LINGO.has(id) ? `${agentName(LINGO.get(id)!.agent)} ${abilityLingo(id)}` : capital(abilityLingo(id)))
/** Put down by hand. Everything else is thrown or cast from where the player stands. */
const HAND_PLACED = new Set(['trapwire', 'spycam', 'alarmbot', 'turret', 'trademark', 'sonic-sensor', 'shear', 'arc-rose'])
export const placeLine = (ability: string, place: string) => `${HAND_PLACED.has(ability) ? 'at' : 'from'} ${place}`

/** How far the walls that run in a straight line reach, in centimeters. */
export const WALL_LENGTH: Record<string, number> = { 'toxic-screen': 6000, 'fast-lane': 4500, blaze: 2100 }

export const percent = (p: number) => `${Math.round(p * 100)}%`
/** "1 match", "2 matches" */
export const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`
/** Win probability in points: "−16" with a real minus sign. */
export const points = (p: number) => {
  const whole = Math.round(Math.abs(p) * 100)
  return whole ? `${p < 0 ? '−' : '+'}${whole}` : '0'
}

/** What the clock on the VOD shows this many seconds into a round. It starts at 1:40 and runs backward. */
export const onClock = (second: number) => {
  const left = Math.max(0, 100 - second)
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
}

const day = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const date = (iso: string) => new Date(`${iso}T00:00:00Z`)
export const longDate = (iso: string) => day.format(date(iso))
export const daysBetween = (from: string, to: string) => Math.round((date(to).getTime() - date(from).getTime()) / 86_400_000)

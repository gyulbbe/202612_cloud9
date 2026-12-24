/** What players and coaches call things. The feed only knows ability ids. */
const LINGO: Record<string, string> = {
  trapwire: 'trip',
  spycam: 'cam',
  'cyber-cage': 'cage',
  alarmbot: 'alarmbot',
  turret: 'turret',
  nanoswarm: 'swarm',
  trademark: 'trap',
  'sonic-sensor': 'sensor',
  'barrier-mesh': 'mesh',
  gravnet: 'net',
  shear: 'trap wall',
  razorvine: 'razorvine',
  'arc-rose': 'arc rose',
  'toxic-screen': 'wall',
  'poison-cloud': 'orb',
  'snake-bite': 'molly',
  'dark-cover': 'smoke',
  paranoia: 'blind',
  'sky-smoke': 'smoke',
  incendiary: 'molly',
  stars: 'star',
  'nebula-dissipate': 'smoke',
  'nova-pulse': 'pulse',
  'gravity-well': 'suck',
  ruse: 'smoke',
  cove: 'smoke',
  'high-tide': 'wall',
  cascade: 'wave',
  'recon-bolt': 'dart',
  'shock-bolt': 'shock dart',
  'owl-drone': 'drone',
  haunt: 'haunt',
  prowler: 'prowler',
  seize: 'seize',
  trailblazer: 'dog',
  'guiding-light': 'flash',
  'guided-salvo': 'missiles',
  'stealth-drone': 'drone',
  'special-delivery': 'stun',
  'fault-line': 'stun',
  aftershock: 'aftershock',
  flashpoint: 'flash',
  'zero-point': 'knife',
  'flash-drive': 'flash',
  'frag-ment': 'molly',
  'slow-orb': 'slow',
  'barrier-orb': 'wall',
  'boom-bot': 'boombot',
  'paint-shells': 'nade',
  blindside: 'flash',
  cloudburst: 'smoke',
  'relay-bolt': 'stun',
  'fast-lane': 'wall',
  curveball: 'flash',
  blaze: 'wall',
  'hot-hands': 'molly',
  'mosh-pit': 'molly',
  wingman: 'wingman',
  dizzy: 'flash',
  leer: 'leer',
}

const AGENTS: Record<string, string> = { 'kay/o': 'KAY/O', killjoy: 'Killjoy' }

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const agentName = (id: string | undefined) => (id ? (AGENTS[id] ?? capital(id)) : '')
export const abilityLingo = (id: string) => LINGO[id] ?? id.replaceAll('-', ' ')
/** Put down by hand. Everything else is thrown or cast from where the player stands. */
const HAND_PLACED = new Set(['trapwire', 'spycam', 'alarmbot', 'turret', 'trademark', 'sonic-sensor', 'shear', 'arc-rose'])
export const placeLine = (ability: string, place: string) => `${HAND_PLACED.has(ability) ? 'at' : 'from'} ${place}`

/** How far the walls that run in a straight line reach, in centimetres. */
export const WALL_LENGTH: Record<string, number> = { 'toxic-screen': 6000, 'fast-lane': 4500, blaze: 2100 }

export const abilityName = (id: string) => id.split('-').map(capital).join(' ')

export const percent = (p: number) => `${Math.round(p * 100)}%`
/** Win probability in points: "−16" with a real minus sign. */
export const points = (p: number) => `${p < 0 ? '−' : '+'}${Math.abs(p * 100).toFixed(0)}`

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const shortDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
export const longDate = (iso: string) => day.format(new Date(`${iso}T00:00:00Z`))
export const shortDate = (iso: string) => shortDay.format(new Date(`${iso}T00:00:00Z`))

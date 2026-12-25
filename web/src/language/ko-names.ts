import { capital } from '../data/words'
import type { KITS as ENGLISH } from './en'
import { byAbility } from './parts'

/** Names as the Korean edition of the game writes them. */

/** Nobody sees it, and no line ends here. Without it, a particle after a percent sign or a bracket can start a new line. */
export const JOIN = '\u2060'

const AGENTS: Record<string, string> = {
  astra: '아스트라',
  breach: '브리치',
  brimstone: '브림스톤',
  chamber: '체임버',
  clove: '클로브',
  cypher: '사이퍼',
  deadlock: '데드록',
  fade: '페이드',
  gekko: '게코',
  harbor: '하버',
  hush: '허시',
  iso: '아이소',
  jett: '제트',
  'kay/o': '케이/오',
  killjoy: '킬조이',
  miks: '믹스',
  neon: '네온',
  omen: '오멘',
  phoenix: '피닉스',
  raze: '레이즈',
  reyna: '레이나',
  sage: '세이지',
  skye: '스카이',
  sova: '소바',
  tejo: '테호',
  veto: '비토',
  viper: '바이퍼',
  vyse: '바이스',
  waylay: '웨이레이',
  yoru: '요루',
}

const MAPS: Record<string, string> = {
  abyss: '어비스',
  ascent: '어센트',
  bind: '바인드',
  breeze: '브리즈',
  corrode: '코로드',
  fracture: '프랙처',
  haven: '헤이븐',
  icebox: '아이스박스',
  lotus: '로터스',
  pearl: '펄',
  split: '스플릿',
  summit: '서밋',
  sunset: '선셋',
}

const WEAPONS: Record<string, string> = {
  ares: '아레스',
  bandit: '밴딧',
  bucky: '버키',
  bulldog: '불독',
  classic: '클래식',
  frenzy: '프렌지',
  ghost: '고스트',
  guardian: '가디언',
  judge: '저지',
  marshal: '마샬',
  melee: '근접 무기',
  odin: '오딘',
  operator: '오퍼레이터',
  outlaw: '아웃로',
  phantom: '팬텀',
  sheriff: '셰리프',
  shorty: '쇼티',
  spectre: '스펙터',
  stinger: '스팅어',
  vandal: '밴달',
  warden: '워든',
}

/** Smokes, walls and flashes by the everyday word, which says more to somebody new. The rest by its own name. */
const KITS: { [A in keyof typeof ENGLISH]: Record<keyof (typeof ENGLISH)[A], string> } = {
  cypher: { trapwire: '함정', spycam: '카메라', 'cyber-cage': '사이버 감옥' },
  killjoy: { alarmbot: '알람봇', turret: '포탑', nanoswarm: '나노스웜' },
  chamber: { trademark: '함정' },
  deadlock: { 'sonic-sensor': '음향 센서', 'barrier-mesh': '장벽망', gravnet: '중력그물' },
  vyse: { shear: '함정 벽', razorvine: '면도날 덩굴', 'arc-rose': '아크 장미' },
  viper: { 'toxic-screen': '벽', 'poison-cloud': '연막', 'snake-bite': '뱀 이빨' },
  omen: { 'dark-cover': '연막', paranoia: '피해망상' },
  brimstone: { 'sky-smoke': '연막', incendiary: '소이탄' },
  astra: { stars: '별', 'nebula-dissipate': '연막', 'nova-pulse': '신성 파동', 'gravity-well': '중력의 샘' },
  clove: { ruse: '연막' },
  harbor: { cove: '연막', 'high-tide': '벽', cascade: '파도' },
  sova: { 'recon-bolt': '정찰용 화살', 'shock-bolt': '충격 화살', 'owl-drone': '드론' },
  fade: { haunt: '귀체', prowler: '추적귀', seize: '포박' },
  skye: { trailblazer: '정찰자', 'guiding-light': '섬광' },
  tejo: { 'guided-salvo': '미사일', 'stealth-drone': '드론', 'special-delivery': '특별 배송' },
  breach: { 'fault-line': '균열', aftershock: '여진', flashpoint: '섬광' },
  'kay/o': { 'zero-point': '제로/포인트', 'flash-drive': '섬광', 'frag-ment': '파편/탄' },
  sage: { 'slow-orb': '둔화 구슬', 'barrier-orb': '벽' },
  raze: { 'boom-bot': '폭발 봇', 'paint-shells': '페인트탄' },
  yoru: { blindside: '섬광' },
  jett: { cloudburst: '연막' },
  neon: { 'relay-bolt': '릴레이 볼트', 'fast-lane': '벽' },
  phoenix: { curveball: '섬광', blaze: '벽', 'hot-hands': '뜨거운 손' },
  gekko: { 'mosh-pit': '폭파봇 지옥', wingman: '지원봇', dizzy: '섬광' },
  reyna: { leer: '눈총' },
}
const LINGO = byAbility(KITS)

const ZONES: Record<string, string> = { Mid: '중앙', Attacker: '공격팀', Defender: '수비팀' }

const REGIONS: Record<string, string> = {
  Alley: '골목',
  Arcade: '오락실',
  Arch: '아치',
  Arches: '아치',
  Art: '그림',
  Back: '후방',
  Bath: '목욕탕',
  Belt: '컨베이어 벨트',
  Bench: '벤치',
  Bend: '굽은 길',
  Blue: '파란색',
  'Boat House': '보트 창고',
  Boba: '보바',
  Boiler: '보일러실',
  Bottom: '하단부',
  Bridge: '다리',
  Cannon: '대포',
  Canteen: '식당',
  Catwalk: '통로',
  Cave: '동굴',
  Club: '클럽',
  Connector: '연결로',
  Courtyard: '안뜰',
  Crane: '크레인',
  Cubby: '은신처',
  Danger: '위험 구역',
  Dish: '안테나',
  Door: '문',
  Doors: '문',
  Drop: '경사',
  Dugout: '대피호',
  Elbow: 'ㄱ자 골목',
  Exit: '출구',
  Fence: '담장',
  Flowers: '꽃집',
  Fountain: '분수',
  Garage: '차고',
  Garden: '정원',
  Gate: '관문',
  Generator: '발전기',
  Gravel: '자갈',
  Green: '녹색',
  Gym: '단련장',
  Hall: '복도',
  Hut: '오두막',
  Kitchen: '주방',
  Lamps: '램프',
  Library: '도서관',
  Link: '연결부',
  Lobby: '로비',
  Long: '긴 길',
  Mail: '우편실',
  Main: '메인',
  Market: '시장',
  Mound: '언덕',
  Nest: '망대',
  Orange: '주황색',
  Pallet: '화물 운반대',
  Pillar: '기둥',
  Pillars: '기둥',
  Pipes: '파이프',
  Pizza: '피자가게',
  Plaza: '광장',
  Pocket: '포켓',
  Pyramids: '피라미드',
  Rafters: '서까래',
  Ramp: '경사로',
  Ramps: '경사로',
  Records: '레코드샵',
  Restaurant: '식당',
  Root: '뿌리',
  Rope: '밧줄',
  Rubble: '잔해',
  Screen: '스크린룸',
  Screens: '스크린룸',
  Secret: '은신처',
  Security: '보안실',
  Sewer: '하수도',
  Shop: '상점',
  Shops: '상점',
  Short: '짧은 길',
  // The game says 지점, but so many players and casters say 사이트 that this one follows them.
  Site: '사이트',
  'Snow Pile': '눈더미',
  Snowman: '눈사람',
  Spawn: '시작 지점',
  Stairs: '계단',
  Teleporter: '순간이동기',
  Tiles: '타일',
  Top: '상단부',
  Tower: '탑',
  Tree: '나무',
  Trophy: '트로피',
  Tube: '튜브',
  Tunnel: '터널',
  Upper: '상단',
  Vent: '환기구',
  Wall: '벽',
  Water: '배수로',
  Waterfall: '폭포',
  Window: '창문',
  Wine: '와인',
  'Wood Doors': '나무 문',
  Yard: '안뜰',
  Yellow: '노란색',
}
const PARTS: Record<string, string> = { left: '왼쪽', right: '오른쪽', upper: '위쪽', middle: '가운데', lower: '아래쪽' }

// What the game adds after this was written keeps its English name.
export const agentOf = (id = '') => AGENTS[id] ?? capital(id)
export const mapOf = (id: string) => MAPS[id] ?? capital(id)
export const weaponOf = (id: string) => WEAPONS[id] ?? capital(id)
export const abilityOf = (id: string) => LINGO.get(id)?.word ?? id.replaceAll('-', ' ')
export const fullAbilityOf = (id: string) => (LINGO.has(id) ? `${agentOf(LINGO.get(id)!.agent)} ${abilityOf(id)}` : capital(abilityOf(id)))

/** "A Lobby near A Root, left" becomes "A 로비의 A 뿌리 쪽(왼쪽)". */
export function placeOf(label: string): string {
  const [here = '', beside] = label.split(' near ')
  return beside ? `${regionOf(here)}의 ${near(beside)}` : regionOf(here)
}

/** "C Window, lower" becomes "C 창문 쪽(아래쪽)", and "B Market near B Boba" becomes "B 시장 쪽(B 보바 근처)". */
export function near(label: string): string {
  const [place = '', part] = label.split(', ')
  const [region = '', beside] = place.split(' near ')
  const exactly = [beside && `${regionOf(beside)} 근처`, part && (PARTS[part] ?? part)].filter(Boolean).join(', ')
  return `${regionOf(region)} 쪽${exactly && `(${exactly})${JOIN}`}`
}

function regionOf(label: string): string {
  const [zone = '', ...rest] = label.split(' ')
  const region = rest.join(' ')
  // A letter alone at the end of a line would not say much.
  return `${ZONES[zone] ?? zone}\u00a0${REGIONS[region] ?? region}`.trim()
}

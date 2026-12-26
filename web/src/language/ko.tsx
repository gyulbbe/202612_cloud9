import { Fragment } from 'react'
import type { Side, Verdict } from '../data/types'
import { besideOf, dayOf, HAND_PLACED, isOnTime, percent as plain, points } from '../data/words'
import type { Language } from './en'
import { abilityOf, agentOf, fullAbilityOf, JOIN, mapOf, near, placeOf, weaponOf } from './ko-names'
import type { Attacker, MayPick, Tempo } from './parts'

/*
 * Player and team names stay in Latin letters, and nobody knows for certain how they end when read out loud. So the
 * particle goes on a Korean word behind them: "skuba 선수가", "NRG 팀의".
 */

/** The consonant that a Korean syllable ends in, by its number. 0 means that there is none. */
const ending = (word: string) => Math.max(0, word.charCodeAt(word.length - 1) - 0xac00) % 28
/** An agent that came into the game later keeps its English name. Then both forms stand there, as Korean writes it when nobody knows. */
const particle = (word: string, closed: string, open: string, either: string) => word + (!/[가-힣]$/.test(word) ? either : ending(word) ? closed : open)
/** "바이퍼를", "오멘을" */
const object = (word: string) => particle(word, '을', '를', '을(를)')
/** "함정이", "장치가" */
const subject = (word: string) => particle(word, '이', '가', '이(가)')
/** "함정과", "장치와" */
const together = (word: string) => particle(word, '과', '와', '과(와)')
/** "오멘으로", "바이퍼로". After ㄹ, which is number 8, it is 로 as well. */
const by = (word: string) => particle(word, ending(word) === 8 ? '로' : '으로', '로', '(으)로')

const day = new Intl.DateTimeFormat('ko-KR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const date = (iso: string) => day.format(dayOf(iso))
const number = (n: number) => n.toLocaleString('ko')
const percent = (p: number) => plain(p) + JOIN
const whole = (p: number) => Math.abs(p * 100).toFixed(0)
/** Stays on one line. */
const glued = (text: string) => text.replaceAll(' ', '\u00a0')
const site = (label: string) => glued(`${label} 사이트`)
/** "6~11회". What was counted is 번, and next to the numbers of rounds "6~11번" would be one of them. */
const times = (low: number, high: number) => `${low === high ? low : `${low}~${high}`}회`
/** "−21~−11%p" */
const span = (low: number, high: number) => `${points(low)}~${points(high)}%p`

const SIDES: Record<Side, string> = { attack: '공격', defense: '수비' }
const MONEY = ['피스톨', '절약', '부분 구매', '전체 구매']
const ROUNDS = MONEY.map((m) => `${m} 라운드`)
const WORDS: Partial<Record<Verdict, string>> = { LOCK: '매우 유력', LIKELY: '유력', LEAN: '가능성 있음' }

const player = (who: string) => `${who}\u00a0선수`
const teamOf = (name: string) => `${name}\u00a0팀`
const side = (ours: boolean) => (ours ? '우리 팀' : '상대 팀')
const attacker = (who: Attacker) => ({ attacks: '공격팀', we: '우리 팀', they: '상대 팀' })[who]
/** "skuba 선수가 바이퍼를" */
const picks = ({ who, agent }: MayPick) => `${player(who)}가 ${object(agentOf(agent))}`
/** Film of the players from when they were with other teams: "adverso 선수가 KRÜ Esports 팀에서". */
const elsewhere = (film: [string, string[]][]) => film.map(([who, teams]) => `${player(who)}가 ${teamOf(teams.join(', '))}에서`).join(', ')

const moved = (gain: number) => `${whole(gain)}%p ${gain < 0 ? '낮' : '높'}`
const league = (r: number) => `이 경기 전까지의 리그 ${number(r)}라운드`
const effect = (a: { gain: number; low: number; high: number }) => `${points(a.gain)}%p(${span(a.low, a.high)})`
const tempo = ({ early, seconds }: Tempo) => (early ? `첫 ${seconds}초` : `${seconds}초 이후`)

/** What the pipeline asks about every team, by the id of the question. Those about a moment end in its second. */
const QUESTIONS: Record<string, string> = {
  agent: '선수가 고르는 요원',
  'pistol-weapon': '피스톨 라운드에 사는 무기',
  'full-buy-weapon': '전체 구매 때 드는 총',
  'defense-setup': '수비 장치를 놓는 곳',
  'setup-site': '감시자가 맡는 사이트',
  'attack-setup': '공격 초반에 스킬을 쓰는 곳',
  'plant-spot': '스파이크를 설치하는 곳',
  'defense-operator-buyer': '수비 때 오퍼레이터를 드는 선수',
  'attack-operator-buyer': '공격 때 오퍼레이터를 드는 선수',
  guards: '수비 선수가 지키는 사이트',
  'defense-position': '수비 선수의 위치',
  'attack-position': '공격 선수의 위치',
  'defense-operator': '오퍼레이터의 위치',
  'defense-late': '수비팀이 15초 이후 스킬을 쓰는 곳',
  'attack-late': '공격팀이 15초 이후 스킬을 쓰는 곳',
  'attacked-site': '공격하는 사이트',
  'attack-pace': '공격하는 속도',
  'defense-first-death': '수비 때 가장 먼저 죽는 선수',
  'attack-first-death': '공격 때 가장 먼저 죽는 선수',
  'after-plant': '스파이크 설치 후 지키는 곳',
}
function question(id: string, title: string): string {
  const [, about = id, second] = /^(.*?)(?:-(\d+))?$/.exec(id)!
  const asked = QUESTIONS[about]
  if (!asked) return title
  return second === undefined ? asked : `${asked}(${Number(second) ? `${second}초 뒤` : '시작할 때'})`
}

export const ko: Language = {
  code: 'ko',
  name: '한국어',

  number,
  date,
  agent: agentOf,
  ability: abilityOf,
  fullAbility: fullAbilityOf,
  map: mapOf,
  weapon: weaponOf,
  place: placeOf,
  site,
  game: (one, other) => `${one} 대 ${other}`,
  versus: (opponent, other) => (other ? `${other} 대 ${opponent}` : `${opponent}전`),
  side: SIDES,
  doing: SIDES,
  money: MONEY,
  inRounds: ROUNDS.map((r) => `${r}에서`),
  verdicts: WORDS,
  chance: (p, league) => `${percent(p)}, 리그 평균 ${percent(league)}`,
  seenIn: (seen, of) => `${of}라운드 중 ${seen}번`,

  page: {
    title: 'Déjà Vu: 내일 만날 상대와 오늘 밤 붙어 보기',
    home: 'Déjà Vu, 첫 화면',
    loading: '지난 경기 기록을 읽는 중…',
    failed: '페이지를 불러오지 못했습니다',
    missing: (file, status) => `${file} 파일을 불러오지 못했습니다${status ? `(${status})` : ''}`,
    cutOff: '라운드 주소가 잘렸습니다. 주소를 다시 받아 주세요.',
    back: '첫 화면으로 돌아가기',
    country: '언어를 직접 고르기 전에는, 접속한 IP 주소가 어느 나라 것인지 country.is에 물어 언어를 정합니다.',
  },

  order: {
    walk: (place) => `${by(place)} 가세요`,
    towards: (place) => `${place} 쪽으로 가세요`,
    from: (place) => `${place}에서`,
    wait: (place) => `${place}에서 기다리세요`,
    use: abilityOf,
    put: (id, place) => `${place}에${HAND_PLACED.has(id) ? '' : '서'} ${abilityOf(id)}`,
    count: { three: '셋', two: '둘', one: '하나', now: '지금' },
    start: '시작하면',
    free: '이제 마음대로 하세요',
  },

  solo: {
    map: (map) => `위에서 내려다본 밤의 ${mapOf(map)}입니다. 주황색 점이 당신입니다.`,
    title: '내일 만날 상대와 오늘 밤 붙어 보세요',
    dot: '주황색 점',
    you: (dot) => <>친구 다섯 명이 한쪽 귀로 지시를 들으며 그 팀처럼 움직입니다. 그중 한 자리에 앉아 보세요. {dot}이 당신입니다.</>,
    sit: '자리에 앉기',
    sound: '소리를 켜 주세요. 글자로도 나옵니다.',
    soundOn: '소리 켜짐',
    soundOff: '소리 꺼짐',
    why: '왜 이 라운드인가요?',

    before: (done, of) => `라운드 시작 전, ${of}개 중 ${done}개 설치`,
    steer: (touch) => (touch ? '가고 싶은 곳을 손가락으로 누르고 계세요' : '방향키나 마우스를 눌러 원 안으로 걸어가세요'),
    press: (touch) => (touch ? '이제 버튼을 누르세요' : '이제 스페이스 바를 누르세요'),
    alone: (touch) => (touch ? '앱이 대신 걷고 있습니다. 지도를 누르면 직접 할 수 있습니다.' : '앱이 대신 걷고 있습니다. 방향키를 누르면 직접 할 수 있습니다.'),
    starts: (n) => `${n}초 뒤에 라운드가 시작됩니다`,
    listen: '라운드가 시작됐습니다. 목소리를 기다리세요.',
    follow: '선을 따라가세요',
    stay: '도착했습니다. 목소리를 기다리세요.',
    onNow: (touch) => (touch ? '“지금”에 버튼을 누르세요' : '“지금”에 스페이스 바를 누르세요'),
    space: '스페이스',

    real: '실제로 있었던 라운드입니다.',
    played: (who) => `방금 ${player(who)}가 되어 보셨습니다`,
    watched: (who) => `이번에는 앱이 ${player(who)} 자리를 맡았습니다`,
    yours: '직접 해 보기',
    when: (team, map, side, against, when, round) =>
      `${when}, ${teamOf(against)}을 상대로 ${teamOf(team)}이 ${mapOf(map)}에서 ${SIDES[side]}하던 ${round}라운드입니다. 목소리가 알려 준 자리와 시간은 모두 그 경기 그대로입니다.`,
    friends: '친구 다섯 명이 한쪽 귀에 이 목소리를 들으면, 여러분 팀은 오늘 밤 이 상대와 연습할 수 있습니다.',
    off: (meters, seconds) =>
      meters === undefined ? '하지 못함' : `${meters.toFixed(1)}m 차이${seconds === undefined ? '' : isOnTime(seconds) ? ', 제때' : `, ${Math.abs(seconds).toFixed(1)}초 ${seconds < 0 ? '빠름' : '늦음'}`}`,
    key: (who, meters, seconds) => `흰색은 ${player(who)}, 주황색은 당신입니다. ${meters}m와 ${seconds}초 안이면 지시를 지킨 것으로 봅니다.`,
    attack: '이제 공격해 보기',
    again: '다시 하기',

    otherSide: '이제 반대편에서 들어가 보세요',
    asThen: (team) => `같은 라운드의 공격팀 자리입니다. ${teamOf(team)} 다섯 명은 그날 한 대로 움직이고, 당신에게 반응하지는 않습니다.`,
    roam: (touch) => (touch ? '가고 싶은 곳을 손가락으로 누르고 계세요.' : '방향키나 마우스로 움직이세요.'),
    skip: '건너뛰기',
    met: (who, place) => `${place}에서 ${player(who)}를 만났습니다`,
    next: (who, id, place, seconds) => `${seconds}초 뒤에 ${player(who)}가 ${place}에${HAND_PLACED.has(id) ? '' : '서'} ${object(abilityOf(id))} 씁니다.`,
    stood: (who, id, seconds) => `${player(who)}의 요원은 ${agentOf(id)}입니다. 라운드 시작 ${seconds}초 만에 만났습니다.`,
    nobody: '아무도 당신을 보지 못했습니다',
    nobodySaw: '30초 동안 다섯 명 중 누구도 만나지 않았습니다. 여기부터는 모두 마음대로 움직입니다.',
    question: '마지막 질문 하나',

    where: (who, id) => `${player(who)}의 ${abilityOf(id)}은 어디서 나올까요?`,
    later: (days, team, side, map, opponent, n) => `${days}일 뒤, ${teamOf(opponent)}을 상대로 ${teamOf(team)}이 ${mapOf(map)}에서 ${SIDES[side]}한 ${n}라운드입니다. 지도에서 한 곳을 고르세요.`,
    result: (right, of, place) => `${of}번 중 ${right}번이 ${place ?? '그곳'}에서 나왔습니다`,
    said: (who, id, place, n, of, p, league) =>
      `${player(who)}의 ${abilityOf(id)}은 ${of}라운드 중 ${n}번 ${place}에서 나왔습니다. 경기 전날 예상은 ${percent(p)}였고, 다른 팀이라면 ${percent(league)}입니다.`,
    one: '저희가 고른 한 경기입니다.',
    all: '다른 경기는 어땠는지 보기',
    five: '친구 다섯 명과 해 보기',
  },
  rehearse: {
    button: '이 습관으로 연습하기',
    about: (n, minutes) => `친구 다섯 명과 휴대폰으로 ${n}라운드, 약 ${minutes}분`,
    elsewhere: '공개 데모에는 다음 연습만 들어 있습니다.',
    one: (team, map) => `${teamOf(team)}의 ${mapOf(map)}`,
    tooFew: '지금 쓰는 요원들로 치른 기록이 적어서 연습할 라운드를 고를 수 없습니다.',
    yourself: (link) => <>방송에서 본 라운드가 있다면 {link('직접 쓸 수')} 있습니다.</>,

    map: (map) => `위에서 내려다본 밤의 ${mapOf(map)}입니다. 고른 라운드가 그 위에서 움직입니다.`,
    title: (team, map) => `오늘 밤 ${mapOf(map)}에서 ${teamOf(team)}과 붙어 보세요`,
    intro: (team, n, minutes) =>
      `친구 다섯 명이 ${teamOf(team)} 선수 다섯 명의 자리에 앉습니다. 한쪽 귀에서 들리는 목소리가 어디로 가고 무엇을 쓸지 실제 경기 그대로 알려 줍니다. 여러분 팀은 그 상대와 ${n}라운드를 겨룹니다. 약 ${minutes}분 걸립니다.`,
    why: '왜 이 라운드들인가요?',

    seats: '친구 다섯 명이 한 자리씩 앉습니다',
    who: '친구, 후보 선수, 아카데미 선수, 스태프 누구든 발로란트를 할 줄 알면 됩니다.',
    scan: '저마다 휴대폰으로 코드를 하나씩 찍으면 됩니다.',
    tap: '여기서 자리를 하나 고르세요. 컴퓨터로 열면 휴대폰으로 찍을 코드가 나옵니다.',
    apart: '앱도 계정도 필요 없습니다. 휴대폰끼리 연결하지 않아도 게임 시계에 맞춰 함께 움직입니다.',
    open: '여기서 열기',
    fewer: '다섯 명이 안 되면 앞자리부터 채우세요. 앞자리일수록 할 일이 많습니다. 두 명뿐이라면 비슷한 팀과의 연습 경기와 별 차이가 없습니다.',
    local: '이 페이지는 지금 이 컴퓨터에서만 열리므로 휴대폰으로는 접속할 수 없습니다. 여기서 자리를 열거나, 인터넷에 올린 페이지를 쓰세요.',

    game: '비공개 게임을 엽니다',
    settings: (map, side, longest) => [
      `사용자 설정 게임을 만듭니다. 모드: 기본, 지도: ${mapOf(map)}. 친구들은 ${side === 'defense' ? '수비팀' : '공격팀'}에서 시작합니다.`,
      '대기실의 옵션에서 ‘치트 활성화’와 ‘리플레이 녹화’를 켭니다. 나중에 무엇이 잘됐는지 리플레이로 볼 수 있습니다. 치트는 발로란트가 연습용 설정에 붙인 이름입니다.',
      '게임 안에서 Esc를 누르고 치트를 엽니다. ‘크레드 무제한’을 켜고, 다섯 명 모두 모든 스킬을 살 수 있는지 확인합니다.',
      ...(longest ? [`구매 시간은 30초인데, 여기서 가장 긴 준비는 ${longest}초쯤 걸립니다. 구매 시간이 시작되면 치트에서 ‘게임 시간 일시 정지’를 켜고, 다섯 명이 모두 준비됐다고 하면 끄세요.`] : []),
      '참가자 모두가 동의한 게임에서만 하세요. 실제 경기에서는 절대 쓰지 마세요.',
    ],

    rounds: '무엇이 나올지는 코치만 압니다',
    secret: '팀에게는 보여 주지 마세요. 라운드를 누르면 지도에서 볼 수 있습니다.',
    own: (map) => `${mapOf(map)}에서 직접 쓴 라운드를 해 보세요`,
    ownSeats: '저마다 한 자리씩 앉습니다',
    ownIntro: '누군가 손으로 쓴 라운드입니다. 한쪽 귀에서 들리는 목소리가 친구마다 어디로 가고 무엇을 쓸지 알려 줍니다. 여러분 팀은 그 상대와 겨룹니다.',
    byHand: '직접 쓴 라운드',
    flaws: '이대로는 사람이 할 수 없습니다.',
    line: (id, n) => `${agentOf(id)}, ${n}번째 줄:`,
    flaw: ({ kind, name = '', meters = 0, seconds = 0 }) =>
      ({
        TooFar: `${seconds.toFixed(1).replace('.0', '')}초 안에 ${Math.ceil(meters)}m를 갈 수 없습니다.`,
        SpokenOver: '앞의 지시를 아직 말하는 중이라 들리지 않습니다.',
        TooMany: '한 사람이 한 라운드에 하기에는 너무 많습니다.',
        OutOfTime: '게임 시계로 1:40에서 1:10 사이여야 하고, 윗줄보다 앞선 시간이면 안 됩니다.',
        NoSuchPlace: `이 맵에 ‘${name}’(이)라는 곳은 없습니다.`,
        NoSuchAbility: `‘${name}’에 맞는 목소리가 없습니다.`,
        Nowhere: '라운드가 시작될 때 어디서 기다리는지 적혀 있지 않습니다.',
      })[kind] ?? '',

    round: (n) => `${n}라운드`,
    source: (against, when, round, won) => `${when}, ${teamOf(against)} 상대, ${round}라운드, ${won ? '승리' : '패배'}`,
    habit: (who, id) => `${player(who)}의 ${abilityOf(id)}`,
    none: '일부러 넣은, 평소와 다른 라운드',
    dealt: '다음 경기에서 나올 만큼만 나옵니다',
    dealtWhy: '습관마다 다음 경기에서 예상하는 만큼만 나오게 골랐습니다. 매번 나온다면 팀이 사실과 다른 것을 배우게 됩니다.',
    forecast: '예상',
    here: '이 연습',

    after: '잘됐나요?',
    afterWhy: (n, pass) =>
      `리플레이를 보면서 지킨 지시를 세어 보세요.${pass ? ` ${percent(pass)} 이상 지켰다면, 이 ${n}라운드는 비슷한 팀과 한 가장 좋은 연습 경기보다 상대를 더 많이 보여 준 것입니다.` : ''}`,
    count: '지킨 지시 세기',
    data: (team, n) => `${teamOf(team)}이 이 맵에서 같은 요원 다섯 명으로 치른 ${n}라운드 중에서 골랐습니다. 경기 데이터는 GRID에서 제공했습니다.`,
  },
  write: {
    map: (map) => `위에서 내려다본 밤의 ${mapOf(map)}입니다. 쓰고 있는 라운드가 그 위에서 움직입니다.`,
    title: '라운드를 직접 써 보세요',
    intro: '경기 기록이 없는 팀이거나 방송에서 새로운 것을 봤다면, 다섯 명이 한 일을 여기에 쓰세요. 사람이 할 수 없는 것이 있으면 바로 알려 줍니다.',
    example: '아래는 쓰는 법을 보여 주려고 지어낸 라운드입니다.',
    empty: '빈 라운드로 시작하기',
    point: '지도에서 한 곳을 누르면, 지금 쓰는 줄의 자리가 그곳으로 바뀝니다.',
    five: '다섯 명이 저마다 하는 일',
    plays: '요원',
    before: '라운드가 시작되기 전',
    during: '라운드가 시작된 뒤',
    clock: '게임 시계',
    what: '할 일',
    where: '자리',
    walk: '이동',
    wait: '대기',
    walker: (id) => `${agentOf(id)} 스킬은 아직 목소리에 없어서, 이동만 지시할 수 있습니다.`,
    nowhere: '자리를 고르세요',
    here: '서 있는 자리',
    remove: '이 줄 지우기',
    putDown: '미리 놓을 것',
    order: '다음 지시',
    fine: '모두 사람이 할 수 있습니다.',
    flawed: (ids) => `이대로는 사람이 할 수 없습니다. ${ids.map(agentOf).join(', ')} 자리를 다시 보세요.`,
    hear: (id) => `${agentOf(id)} 자리에서 들어 보기`,
    codes: '친구 다섯 명과 해 보기',
    keep: '라운드 전체가 이 페이지의 주소에 들어 있습니다. 주소를 복사해 두거나 보내면 됩니다.',
    code: (link) => <>코드를 쓰는 사람은 IntelliJ IDEA에서 {link('Kotlin 언어로')} 똑같이 쓸 수 있습니다.</>,
    change: '이 라운드 고치기',
    another: '생각해 둔 라운드가 있다면 직접 써 보세요',
  },
  seat: {
    you: (who, id) => `오늘 밤 당신은 ${who ? player(who) : agentOf(id)}입니다`,
    how: (id, team, side, map, n, uses) =>
      `${team && `${teamOf(team)}이 `}${mapOf(map)}에서 ${SIDES[side]}할 때의 ${agentOf(id)} 자리입니다. ${n}라운드 동안 목소리가 ${uses ? '어디로 가고 무엇을 쓸지' : '어디로 갈지'} 알려 줍니다. 30초가 지나면 마음대로 하세요.`,
    rules: (id) => [
      '이 휴대폰의 이어폰 한쪽만 끼세요. 다른 쪽 귀로는 게임 소리를 들으세요.',
      `${object(agentOf(id))} 고르고, 라운드마다 스킬을 모두 사세요.`,
      '참가자 모두가 동의한 비공개 연습 게임에서만 하세요. 실제 경기에서는 절대 쓰지 마세요.',
    ],
    test: '목소리 들어 보기',
    testAgain: '한 번 더',
    silent: '안 들리면 소리를 키워 보세요.',
    heard: '잘 들립니다',
    loading: '목소리를 아직 받는 중입니다.',
    loaded: '목소리를 모두 받았습니다. 이제 인터넷이 끊겨도 됩니다.',
    new: '처음이신가요?',
    warmUp: '지어낸 라운드로 몸풀기',
    real: '이제 진짜 라운드로',
    warm: '이게 전부입니다. 방금 라운드는 지어낸 것이고, 다음 라운드부터는 실제로 있었던 것입니다.',
    round: (who, id, n, of) => `${who ? player(who) : agentOf(id)}, ${of}라운드 중 ${n}번째`,
    leave: '자리 고르기',

    ready: '구매 시간을 기다리세요',
    readyWhy: '시작하면 버튼을 누르세요. 무엇을 놓을지 목소리가 하나씩 알려 줍니다.',
    setUp: '구매 시간 시작',
    say: '준비됐다고 말하세요.',
    later: '다음 지시는 라운드 중에 나옵니다',
    repeat: '다시 듣기',
    go: '0:05에 누르기',
    goWhen: '구매 시간 시계를 보세요',
    hands: '손을 다시 키보드에 올리세요',
    listen: '목소리를 들으세요',
    stop: '너무 일찍 눌렀다면 멈추기',
    freeWhy: '다음 라운드까지 목소리는 나오지 않습니다.',
    next: (n) => `${n}번째 라운드`,
    nextWhen: '구매 시간이 시작되면 누르세요',
    last: '마지막 라운드였습니다',
    lastWhy: '이제 공격하던 사람이 자리에 앉아 보세요. 같은 라운드를 한 번 더 해도 좋습니다.',
    again: '첫 라운드부터 다시',
  },
  look: {
    map: (map) => `위에서 내려다본 ${mapOf(map)}입니다. 원 안이 지시한 자리입니다.`,
    title: '지시를 얼마나 지켰나요?',
    intro: '이 페이지 옆에 리플레이를 열어 두세요. 지시마다 원 안에서, 정해진 시간에 썼는지 보면 됩니다. 확인할 수 없으면 못한 것으로 셉니다.',
    who: '누가 자리에 앉았나요?',
    walks: (ids) => `${ids.map(agentOf).join(', ')} 자리는 이 라운드들에서 걷기만 하므로 셀 것이 없습니다.`,
    which: (round, of, who, id) => `${of}라운드 중 ${round}번째, ${who && `${player(who)}의 `}${agentOf(id)}`,
    before: '라운드가 시작되기 전',
    between: (from, to) => `게임 시계로 ${from}에서 ${to} 사이`,
    yes: '했음',
    no: '못함',
    order: (n, of) => `지시 ${of}개 중 ${n}번째`,
    undo: '하나 뒤로',
    all: '모두 확인했습니다.',
    nobody: '자리에 앉은 사람이 없습니다.',
    again: '처음부터 다시 보기',
    back: '연습 화면으로 돌아가기',
    done: (n, of) => `지시 ${of}개 중 ${n}개를 지켰습니다`,
    unfinished: (n) => `${n}개가 남았습니다. 모두 확인하면 결과가 나옵니다.`,
    enough: (pass, seats, n) => `충분합니다. ${seats}명이 ${n}라운드를 할 때 ${percent(pass)} 이상 지키면, 비슷한 팀과 한 가장 좋은 연습 경기보다 상대를 더 많이 보여 줍니다.`,
    short: (pass, seats, n) => `아직 부족합니다. ${seats}명이 ${n}라운드를 할 때 ${percent(pass)} 이상 지켜야, 비슷한 팀과 한 가장 좋은 연습 경기보다 상대를 더 많이 보여 줍니다.`,
    never: (seats) => `${seats}명으로는 비슷한 팀과 한 가장 좋은 연습 경기보다 더 보여 줄 수 없습니다.`,
    met: (met, similar, n) =>
      `지난 ${number(n)}경기로 계산하면, 이만큼 따라 한 라운드에는 상대가 다음 경기에서 쓴 것의 ${percent(met)}가 들어 있었습니다. 비슷한 팀과의 연습 경기는 ${percent(similar)}였습니다.`,
    unproven: '이렇게 해서 라운드를 더 이기는지는 아직 아무도 재 보지 않았습니다.',
    copy: '결과 복사하기',
    copied: '복사했습니다',
  },

  header: {
    match: '경기',
    prepare: '다음 경기 준비',
    replay: '지난 경기로 확인',
    ourNext: (team) => `우리 팀 ${team}`,
    next: (team) => `다음 상대 ${team}`,
    habits: (n) => `습관 ${n}개`,
    nothing: '반복되는 습관 없음',
    noFilm: '이 맵들의 경기 기록 없음',
    print: '인쇄',
    printAll: (sheets) => `${sheets}장 모두 인쇄`,
    proof: '얼마나 맞나요?',
    nextMatch: '다음 경기',
    map: '맵',
    team: '분석할 팀',
    us: '우리 팀',
    side: '공격과 수비',
    counted: () => '개 습관',
  },

  headline: {
    on: (side, map, money) => `${mapOf(map)}\u00a0${SIDES[side]}${money === undefined ? '' : ` ${ROUNDS[money]}`}`,
    again: (n, team, on) => `${teamOf(team)}이 ${on}에서 또 할 행동 ${n}가지`,
    expect: (n, team, on) => `${teamOf(team)}의 ${on}에서 예상되는 습관 ${n}가지`,
    givesAway: (n, team, on) => `${teamOf(team)}의 ${on}에서 드러나는 습관 ${n}가지`,
    if: (title, some) => `${some.map(picks).join(', ')} ${glued('고를 때')}, ${title}`,
    look: (n, team, on) => `눈여겨볼 점 ${n}가지: ${teamOf(team)}의 ${on}`,
    nothing: (team, on) => `${teamOf(team)}의 ${on}: 뚜렷한 특징 없음`,
    noFilm: (team, on) => `${teamOf(team)}의 ${on}: 지난 경기 기록 없음`,
    otherAgents: (team, _n, on) => `${teamOf(team)}의 ${on}: 다른 요원을 골라 해당하는 습관 없음`,
    did: (who, on) => `${who}, 지금까지 ${on}에서 한 행동`,
    film: (layer, who, n, on) =>
      `${who}, 지금까지 ${on}에서 ${{ operator: '오퍼레이터를 든 곳', kills: `${number(n)}킬을 올린 곳`, utility: `쓴 스킬 ${number(n)}회` }[layer]}`,
  },

  brief: {
    show: '무엇을 볼까요?',
    did: () => '지금까지 한 행동',
    again: () => '또 할 행동',
    unlikely: (some) => `${some.map((p) => `${picks(p)} 고를 확률은 ${percent(p.pick)}`).join(', ')}입니다.`,
    if: (some) =>
      some.length === 1
        ? `${picks(some[0]!)} 고를 때의 예상입니다${glued(`(고를 확률 ${percent(some[0]!.pick)})`)}.`
        : `${some.map((p) => `${picks(p)}(확률 ${percent(p.pick)})`).join(', ')} 고를 때의 예상입니다.`,
    from: (uses) => `지난 기록에 있는 스킬 사용 ${number(uses)}회를 분석했습니다.`,
    seeAll: '전부 보기',
    unseen: (team, map) => `${teamOf(team)}이 ${mapOf(map)}에서 치른 이전 경기는 데이터에 없습니다.`,
    otherFilm: (film) => `아래는 ${elsewhere(film)} 뛴 기록입니다.`,
    fromOtherFilm: (film) => `이 예상은 ${elsewhere(film)} 뛴 기록으로 만들었습니다.`,
    noReel: '지난 기록을 불러오지 못했습니다. 페이지를 새로고침해 보세요.',
    watch: (some, minutes, ours) => (ours ? `상대는 ${some}개 라운드(${minutes}분)${JOIN}를 먼저 볼 것입니다.` : `경기 영상에서 ${some}개 라운드(${minutes}분)${JOIN}를 먼저 보세요.`),
    watchOf: (some, all, minutes, of, ours) =>
      ours
        ? `상대는 우리 팀 영상 ${all}라운드(${of}분) 중 ${some}개 라운드(${minutes}분)${JOIN}를 먼저 볼 것입니다.`
        : `상대 팀 영상 ${all}라운드(${of}분) 중 ${some}개 라운드(${minutes}분)${JOIN}를 먼저 보세요.`,
    showClips: () => '목록 보기',
    kindOfRound: '라운드 종류',
    anyRound: '모든 라운드',
    look: '눈여겨볼 점',
    lookBegun: '경기 전날 예상은 50% 미만',
    lookMoney: '모든 라운드를 합치면 50% 미만',
    lookWhy: (ours) => `확률은 절반이 안 되지만 ${ours ? '우리' : '이'} 팀만의 뚜렷한 특징`,
    graded: (words, n) =>
      `${words.map((w) => `${WORDS[w.word as Verdict]}: 예상 ${percent(w.said)}, 실제 ${percent(w.was)}`).join('. ')}. 습관 ${number(n)}개로 확인했습니다.`,
    proof: '검증 결과 모두 보기',
    silence: (n, team, map, ours) =>
      ours
        ? `${mapOf(map)}에서 치른 지난 ${n}경기에서 상대가 노릴 만한 습관을 찾지 못했습니다.`
        : `${mapOf(map)}에서 치른 지난 ${n}경기에서 ${teamOf(team)}만의 뚜렷한 특징을 찾지 못했습니다. 평균적인 팀을 상대하듯 준비하고, 남는 시간은 다른 곳에 쓰면 됩니다.`,
    otherTeams: '아래는 선수들이 다른 팀에서 뛴 기록입니다.',
    most: (map, side, n) => `볼 것이 가장 많은 곳: ${mapOf(map)} ${SIDES[side]}(습관 ${n}개)`,
    terms: {
      title: '용어 풀이',
      list: [
        ['맵', '경기를 치르는 장소입니다. 헤이븐, 로터스처럼 이름이 있고, 한 경기에서 여러 맵을 치르기도 합니다.'],
        [
          '라운드',
          '공격팀 5명과 수비팀 5명이 겨루는 한 판입니다. 시작 전 구매 시간에 장비를 사고 스킬을 준비합니다. 제한 시간은 1분 40초입니다. 그 안에 스파이크를 설치하면, 수비팀이 해체하지 않는 한 45초 뒤에 터집니다. 12라운드가 끝나면 공격과 수비를 바꾸고, 먼저 13번 이긴 팀이 그 맵을 이깁니다. 12 대 12가 되면 연장전을 합니다.',
        ],
        [
          '습관',
          '한 선수가 같은 곳에서 같은 스킬을 자주 쓰는 것입니다. 스파이크를 자주 같은 곳에 설치하는 것도 습관입니다. 리포트의 빨간 동그라미 번호는 다른 팀보다 뚜렷하게 자주 하는 습관이고, 점선 동그라미 번호는 평균적인 팀이 하는 행동입니다.',
        ],
        ['스파이크', '폭탄입니다. 공격팀은 이것을 설치하려 하고, 수비팀은 막거나 해체합니다.'],
        ['사이트', '스파이크를 설치할 수 있는 구역입니다. 맵마다 두세 곳이 있고 A, B, C로 부릅니다.'],
        ['지도의 위치 이름', '한국어판 게임에 나오는 이름입니다. 선수들은 흔히 중앙을 미드, 긴 길을 롱, 짧은 길을 숏, 연결부를 링크, ㄱ자 골목을 엘보라고 부릅니다.'],
        [
          '요원, 조합, 스킬',
          '요원은 선수가 맵마다 고르는 캐릭터입니다. 한 팀이 고른 요원 5명을 조합이라고 합니다. 요원마다 연막, 벽, 카메라처럼 서로 다른 스킬이 있습니다.',
        ],
        ['감시자, 수비 장치', `감시자는 주로 함정, 카메라, 포탑으로 사이트를 지키는 요원입니다. 그렇게 놓아둔 것을 여기서는 수비 장치라고 합니다. 선수들은 흔히 ‘세팅’${JOIN}이라고 합니다.`],
        ['오퍼레이터', '가장 비싼 저격총입니다. 대개 한 발에 상대를 쓰러뜨립니다.'],
        ['피스톨 라운드', '전반과 후반의 첫 라운드입니다. 가진 돈이 적어서 모두 권총으로 싸웁니다.'],
        [
          '절약, 부분 구매, 전체 구매',
          '그 라운드에 팀이 장비를 얼마나 샀는지를 나타냅니다. 거의 사지 않으면 절약(이코), 일부만 사면 부분 구매(하프바이), 필요한 것을 다 사면 전체 구매(풀바이)입니다.',
        ],
        ['매우 유력, 유력, 가능성 있음', '한 라운드에 그 습관이 나올 확률입니다. 차례로 70% 이상, 50% 이상, 30% 이상입니다.'],
        [
          '%p, 95% 신뢰 구간',
          '%p는 두 비율의 차이입니다. 승률이 50%에서 43%가 되면 −7%p입니다. 95% 신뢰 구간은 우연까지 고려했을 때 실제 값이 있을 만한 범위입니다.',
        ],
      ],
    },
  },

  habit: {
    did: (s) => (s.family === 'plant-spot' ? `${site(s.what)}에 스파이크 설치` : glued(`${agentOf(s.agent)} ${abilityOf(s.what)}`)),
    full: (s) => {
      if (s.family !== 'plant-spot') return `${placeOf(s.place)}${HAND_PLACED.has(s.what) ? '에' : '에서'} ${ko.habit.did(s)}`
      const beside = besideOf(s)
      return `${site(s.what)}${beside ? `의 ${near(beside)}` : ''}에 스파이크 설치`
    },
    legend: { chance: '라운드마다 나올 확률', others: '다른 팀 평균', seen: '나옴', notSeen: '안 나옴' },
    notPicked: (id) => `이번에는 ${object(agentOf(id))} 고르지 않음`,
    notNow: '해당 없음',
    ifPicked: (id, chance) => `${object(agentOf(id))} 고를 때만 해당${glued(`(고를 확률 ${percent(chance)})`)}`,
    expect: (low, high, of) => `${of}라운드 중 ${times(low, high)} 예상`,
    ahead: (low, high, of) => `남은 ${of}라운드 중 ${times(low, high)}`,
    left: (n) => `${n}라운드 남음`,
    seen: (n, of) => `${of}라운드 중 ${n}번 나옴`,
    over: '모두 끝남',
    which: '라운드 보기',
    sample: (m, r, anyKind, league) => `${m}경기 ${r}라운드${anyKind ? '(모든 종류)' : ''}, 다른 팀 ${percent(league)}`,
    tells: () => '이 습관이 나오면 공격하는 곳:',
    usually: (p) => `, 평소 ${percent(p)}`,
    fate: (who, parts, strong) => (
      <>
        이 습관이 나왔을 때 {attacker(who)} 승리:{' '}
        {parts.map((p, i) => (
          <Fragment key={p.site ?? ''}>
            {i > 0 && ', '}
            {p.site && glued(`${site(p.site)}로 간 `)}
            {strong(glued(`${p.rounds}번 중 ${p.won}번`))}
          </Fragment>
        ))}
      </>
    ),
    why: (film, r, id, said) => {
      const same = plain(film) === plain(said)
      return `지난 기록에서는 ${percent(film)}였${same ? '고' : '지만'}(${id ? `${by(agentOf(id))} 치른 ` : ''}${r}라운드), 경기 전 예상${same ? '도' : '은'} ${percent(said)}입니다.`
    },
    recent: (league) => `최근 경기일수록 더 크게 반영하고, 기록이 적을수록 다른 팀들의 비율인 ${percent(league)}에 가깝게 예상합니다.`,
    old: (age, fades, league) =>
      `가장 최근 기록이 ${age}일 전 것이고, 이 스킬의 기록은 ${fades}일이 지나면 절반만 반영합니다. 그래서 다른 팀들의 비율인 ${percent(league)}에 더 가깝게 예상합니다.`,
    tell: (_ours, where, chance, r, usual, strong) => (
      <>
        {strong('이 스킬이 여기서 보인 라운드')}에서는 공격팀이 {site(where)}로 간 비율이 {percent(chance)}였습니다(리그 {number(r)}라운드). 평소에는 {percent(usual)}입니다.
      </>
    ),
    before: (seconds) => `보통 구매 시간이 끝나기 ${seconds}초 전에 준비해 둡니다.`,
    atOnce: '보통 라운드가 시작되자마자 나옵니다.',
    after: (seconds) => `보통 라운드 시작 ${seconds}초 뒤에 나옵니다.`,
    anyMoney: '가진 돈에 따라 거의 달라지지 않습니다.',
    rounds: '경기 영상에서 찾아볼 라운드',
    lost: (lost, of, ours) => `이 습관이 나온 ${of}라운드 중 ${side(ours)}이 진 라운드는 ${lost}개입니다. 테두리로 표시했으니 그 라운드부터 보세요.`,
    noSite: (n) => `공격팀이 사이트에 들어가지 않은 라운드도 ${n}개 있습니다.`,
    noAdvice: (link) => (
      <>
        이 기록은 어디를 살펴볼지 알려 줄 뿐, 어디를 공격할지는 알려 주지 않습니다. 전에 뚫린 수비 장치 쪽을 다시 공격하는 것이 유리한지는{' '}
        {link('증명하지 못했습니다')}.
      </>
    ),
    of: (n, of) => `${of}번 중 ${n}번`,
    round: (n, seen, attack) =>
      `라운드 ${n}: ${seen ? '나옴' : '안 나옴'}${attack ? `, 공격팀이 ${attack.site ? `${site(attack.site)}로 가서` : '사이트에 들어가지 않고'} ${attack.won ? '이김' : '짐'}` : ''}`,
  },

  setups: {
    worst: (where, cost, some) => (
      <>
        시작 35초 안에 공격하면 가장 불리한 곳: {where} 사이트. {some.length > 0 && `${some.map((p) => `${picks(p)} 고르`).join('거나 ')}면 `}공격팀의 라운드 승리 확률 {points(cost)}%p.
      </>
    ),
    why: '이유',
    avoid: '빠른 공격이 불리한 곳',
    title: '수비 장치를 놓는 곳',
    on: (id) => `선수가 ${agentOf(id)}의 수비 장치를 놓는 사이트`,
    onIf: (id, pick) => `선수가 ${object(agentOf(id))} 고르면(확률 ${percent(pick)}) 수비 장치를 놓는 사이트`,
    early: (cost) => `빠른 공격 승률 ${points(cost)}%p`,
    most: '수비 장치를 대부분 그 사이트에 놓을 확률입니다.',
    split: (rest) => `나머지 ${percent(rest)}의 라운드에서는 여러 사이트에 나눠 놓습니다.`,
    sum: (chance, gain, where) => `사이트에 적은 수치는 이 맵의 승률 차이에 수비 장치를 놓을 확률을 곱한 값입니다. ${site(where)}는 ${whole(gain)}%p의 ${percent(chance)}이므로 약 ${whole(chance * gain)}%p입니다.`,
    trial: (gain) => `이전 리포트에서 수비 장치가 놓일 확률을 50% 이상으로 본 사이트에서는, 빠른 공격의 승률이 같은 사이트의 다른 경우보다 ${whole(gain)}%p 낮았습니다.`,
    trialUnproven: (r) => `다만 ${number(r)}라운드는 증명하기에 적은 수입니다. 경고는 참고로만 보세요.`,
  },

  cost: {
    all: (id) => `${agentOf(id)}의 수비 장치`,
    one: fullAbilityOf,
    holds: (into, gain, low, high, r) =>
      `시작 35초 안에 사이트에 들어간 공격은 그곳에 ${subject(into)} 있으면 승률이 ${moved(gain)}습니다(95% 신뢰 구간 ${span(low, high)}). ${by(league(r))} 추정한 이 맵의 값입니다. 리그 전체로 보면, 승률 차이는 기간을 앞뒤 절반으로 나눠도 두 기간 모두에서 나타났습니다.`,
    elsewhere: (into, gain, low, high, r) =>
      `리그 전체로 보면 시작 35초 안에 ${together(into)} 마주친 공격은 승률이 낮습니다. 이 맵에서 얼마나 낮은지는 말할 수 없습니다. 승률 차이는 ${points(gain)}%p로 추정되지만, ${league(r)}만으로는 ${points(low)}%p에서 ${points(high)}%p까지 모두 가능합니다.`,
    luck: (into, gain, low, high, r) =>
      `시작 35초 안에 ${together(into)} 마주친 공격은 승률이 ${moved(gain)}았습니다(95% 신뢰 구간 ${span(low, high)}, ${league(r)}). 여러 가지를 한꺼번에 시험하면 이 정도 차이는 우연히 나올 수도 있으니, 이 결과를 믿고 계획을 세우지는 마세요.`,
    unproven: (into, gain, low, high, r) =>
      `시작 35초 안에 ${together(into)} 마주친 공격이 불리한지는 증명하지 못했습니다. 승률 차이는 ${points(gain)}%p로 추정되지만, ${league(r)}만으로는 ${points(low)}%p에서 ${points(high)}%p까지 모두 가능합니다.`,
  },

  standard: {
    title: (map) => `평균적인 팀의 ${mapOf(map)} 플레이`,
    bring: (id) => `${object(agentOf(id))} 고를 때`,
    picked: (p) => `(전체 조합의 ${percent(p)}에 포함)`,
    does: (id, place) => `${placeOf(place)}${HAND_PLACED.has(id) ? '에' : '에서'} ${abilityOf(id)}`,
    rate: (p) => `라운드의 ${percent(p)}`,
  },

  minor: {
    plants: '스파이크를 설치하는 곳',
    plantsWhy: '그 사이트에 설치할 때, 지도에 표시한 자리를 고를 확률입니다.',
    traps: '습관처럼 보이지만 아닌 것',
    trap: (film, chance) => `지난 기록 ${percent(film)}, 예상 ${percent(chance)}`,
    standard: (n, more) => `${more ? '그 밖에 ' : ''}모든 팀이 여기서 하는 행동 ${n}가지`,
    league: (chance, league) => `${percent(chance)}, 리그 평균 ${percent(league)}`,
  },

  watch: {
    title: (ours) => (ours ? '상대가 먼저 볼 라운드' : '먼저 볼 라운드'),
    all: (ours) => `지도에 표시한 습관이 나왔고 ${side(ours)}이 진 라운드입니다.`,
    from: (n, ours) => `지도에 표시한 습관이 나왔고 ${side(ours)}이 진 라운드 ${n}개 중에서, 확률이 높은 습관과 최근 경기부터 골랐습니다.`,
    match: '경기',
    round: '라운드',
    habits: '습관',
    attack: '공격(남은 시간)',
    noSite: '진입 없음',
    hit: (where, clock) => `${where}, ${clock}`,
  },

  lineup: {
    title: '선수별 예상',
    player: '선수',
    agent: '요원',
    guards: '시작 5초 뒤 지키는 곳',
    operator: '오퍼레이터',
    pistol: '권총',
    unknown: '예상 어려움',
    mostLikely: (id, p) => `가장 가능성 높은 요원: ${agentOf(id)} ${percent(p)}`,
    noFilm: '기록 없음',
    note: `‘예상 어려움’${JOIN}은 확률이 33%${JOIN}를 넘는 요원이 없다는 뜻입니다. 오퍼레이터(저격총)${JOIN}는 팀이 전체 구매를 했을 때 그 선수가 들 확률입니다. 어디에서 드는지는 경기마다 달라서 예상하지 않습니다. 권총은 피스톨 라운드에서 들 가능성이 가장 큰 무기와 그 확률입니다.`,
  },

  stage: {
    label: '지도에 표시한 습관',
    early: (cost) => `빠른 공격 ${points(cost)}%p`,
    tag: 120,
    mark: (who, s, p) => `${who}, ${ko.habit.full(s)}: ${percent(p)}`,
    standard: (id, what, place, rate) => `${placeOf(place)}${HAND_PLACED.has(what) ? '에' : '에서'} ${agentOf(id)} ${abilityOf(what)}: 리그 평균 ${percent(rate)}`,
    key: {
      rings: '고리 2개: 2경기에서 나옴',
      full: '확률 50% 이상',
      aim: '스킬이 향하는 곳',
      plant: '자주 설치하는 곳',
      heat: '진할수록 오래 있던 곳',
      kill: '여기서 1킬',
      kills: '여기서 여러 킬',
      use: '여기서 1회 사용',
      uses: '같은 곳에서 여러 번',
    },
  },

  film: {
    sample: (layer, m, r) => `지난 ${m}경기, ${r}라운드에서 ${{ utility: '쓴 스킬', kills: '나온 킬', operator: `오퍼레이터(저격총)${JOIN}를 든 위치` }[layer]}입니다.`,
    oversells: (said, was) =>
      `이렇게 횟수만 세면 습관이 실제보다 뚜렷해 보입니다. 리그 전체로 보면 ${percent(said)}로 보이던 습관이 다음 경기에서는 ${percent(was)}에 그쳤습니다. 점은 스킬이 떨어진 곳이 아니라 선수가 서 있던 곳입니다.`,
    holders: (likely, strong) => (
      <>
        다음 경기의 전체 구매 라운드에서 들 확률:{' '}
        {likely.map(({ name, p }, i) => (
          <Fragment key={name}>
            {i > 0 && ', '}
            {strong(name)} {percent(p)}
          </Fragment>
        ))}
        .
      </>
    ),
    noHolder: `다음 경기의 전체 구매 라운드에서 들 확률이 10%${JOIN}를 넘는 선수는 없습니다.`,
    history: (link) => <>누가 드는지는 다음 경기에도 이어지지만, 어디에서 드는지는 {link('이어지지 않습니다')}. 그러니 이 지도는 지난 기록으로만 보세요.</>,
    layer: '무엇을 표시할까요?',
    layers: { utility: '스킬', operator: '오퍼레이터', kills: '킬' },
    unit: { utility: '회', operator: '(시간 비율)', kills: '킬' },
    player: '선수',
    allPlayers: '모든 선수',
    notInLineup: '(이번 출전 선수 아님)',
    ability: '스킬',
    weapon: '무기',
    everything: '전체',
    comp: '함께 나온 요원',
    anyAgent: '모든 요원',
    patch: '패치',
    allPatches: '모든 패치',
    time: '라운드 시작 후 시간',
    bands: ['15초까지', '15~40초', '그 뒤'],
    operatorBands: ['20초까지', '20~40초', '그 뒤'],
    empty: '이 조건에 맞는 기록이 없습니다. 모든 선수나 모든 패치를 고르거나 시간을 더 넓게 잡아 보세요.',
  },

  live: {
    label: '경기 중 기록',
    start: '경기 중인가요?',
    how: (ours) => `라운드가 끝나면 번호를 누르고 ${side(ours)}이 한 행동을 표시하세요. 예상이 바로 바뀝니다.`,
    ask: (round) => `라운드 ${round}: 이 행동이 나왔나요?`,
    clear: '모두 지우기',
    picked: (who, id) => (
      <>
        {who} 선수가 {object(agentOf(id))} 골랐나요?
      </>
    ),
    likely: (p) => `확률 ${percent(p)}`,
    pickedLabel: (who, id) => `${who}, ${agentOf(id)}`,
    seen: (round, n) => `라운드 ${round}, 습관 ${n}개 나옴`,
    unsaid: (round) => `라운드 ${round}, 아직 기록 없음`,
    overtime: '연장 라운드 추가',
    habit: (round, who, s) => `라운드 ${round}, ${who}, ${ko.habit.did(s)}`,
    yes: '예',
    no: '아니요',
    none: '모두 안 나옴',
    rest: '나머지는 안 나옴',
    onward: (round) => `라운드 ${round} 기록하기`,
    andOn: (no, round) => `${no}, 라운드 ${round} 기록하기`,
    done: '완료',
  },

  replay: {
    before: '경기 전',
    evening: '경기 전날로 되돌린 화면입니다. 재생하면 한 라운드씩 진행됩니다.',
    latest: (team) => `데이터에 있는 ${teamOf(team)}의 마지막 경기입니다.`,
    play: '라운드 재생',
    pause: '일시정지',
    cell: (round, team, won, n) => `라운드 ${round}, ${team} ${won ? '승리' : '패배'}, 습관 ${n}개 나옴`,
    ahead: (round) => `라운드 ${round}, 아직 하지 않음`,
    round: (r, team, attacking) =>
      `라운드 ${r.number}, ${r.money === undefined ? ROUNDS[0] : `${teamOf(team)} ${MONEY[r.money]}`}: ${attacking ? teamOf(team) : '공격팀'}이 ${
        r.site ? `${r.clock ? `${r.clock} 남았을 때 ` : ''}${site(r.site)}로 갔습니다` : '사이트에 들어가지 않았습니다'
      }. ${teamOf(team)}이 ${r.won ? '이겼' : '졌'}습니다.`,
    score: (said, did, strong) => (
      <>
        습관: 예상 {strong(`${said}회`)}, 실제 {strong(`${did}회`)}
      </>
    ),
    whole: (said, did) => `· 경기 전체로는 예상 ${said}회, 실제 ${did}회`,
  },

  proof: {
    back: '리포트로 돌아가기',
    said: '예상',
    did: '실제',
    happened: '실제',
    forecast: 'Déjà Vu의 예상',
    film: '지난 기록에서 센 비율',
    numbers: '숫자로 보기',

    lock: {
      title: (was) => `‘매우 유력’${JOIN}으로 예상한 습관은 실제로 라운드의 ${percent(was)}에서 나왔습니다`,
      how: (graded, dots) =>
        `이미 치른 경기를 날짜순으로 하나씩 따라갔습니다. 프로 경기 ${graded}개마다, 각 팀만의 뚜렷한 특징 중 다시 나올 것을 경기 전에 적어 두었습니다. 그때 쓸 수 있는 정보는 이전 경기, 출전 선수, 맵뿐이었습니다. 그런 다음 실제로 나온 횟수를 셌습니다. 점 하나는 습관이 나올 기회가 있었던 ${dots}경기 중 하나입니다.`,
      agent: '습관마다 정해진 요원이 있어서, 선수가 그 요원을 골라야 나올 수 있습니다. 리포트에는 요원을 고를 확률을 따로 적었고, 습관은 그 요원을 고른 라운드에서만 채점했습니다.',
      word: '예상 등급',
      filmSaid: '지난 기록',
      habits: '채점한 습관',
      ours: 'Cloud9, Cloud9 GC 경기',
      others: '그 밖의 경기',
      label: (n) => `${n}경기. 습관이 나올 것으로 예상한 횟수와 실제로 나온 횟수를 비교했습니다. 점들은 대각선을 따라 놓여 있습니다.`,
      match: '경기',
      diagonal: '예상과 똑같음',
      x: '예상한 횟수',
      y: '실제로 나온 횟수',
      tip: (said, did) => `예상 ${said}회, 실제 ${did}회`,
    },

    evenings: {
      title: (friends, done, scrim) =>
        `경기 기록으로 계산하면, 지시의 ${percent(done)}를 지킨 친구 다섯은 다음 경기에 나올 것의 ${percent(friends)}를 미리 보여 줍니다. 비슷한 팀과의 연습 경기는 ${percent(scrim)}입니다.`,
      how: (graded, uses, done) =>
        `이 가운데 ${number(graded)}경기로 계산했습니다. 상대가 라운드 첫 30초에 쓴 스킬 중 전날 저녁에 이미 만난 것, 곧 같은 자리에서 나온 같은 스킬이 얼마나 되는지 셌습니다. 스킬은 모두 ${number(uses)}번입니다. 사람은 놓치는 것이 있으므로 친구들은 지시의 ${percent(done)}만 지킨다고 보았습니다. 연습 경기는 기록이 남지 않으므로, 다른 팀의 실제 경기에서 같은 수의 라운드를 무작위로 뽑아 대신했습니다.`,
      can: (l) =>
        `사람이 목소리를 따라 할 수 있을까요? 선수 한 명의 한 라운드를 한 자리로 쳐서, ${number(l.seats)}자리를 지시로 바꿔 계산해 보았습니다. 지시를 모두 지키면 실제 선수가 있던 곳에서 평균 ${l.metersOff.toFixed(1)}m 떨어져 있고, 선수가 쓴 스킬의 ${percent(l.asked)}를 쓰게 됩니다. 라운드가 시작된 뒤에 사람이 할 수 없는 지시는 ${l.problems ? `${number(l.problems)}개였습니다` : '하나도 없었습니다'}. 라운드의 ${percent(l.pauses)}는 시작 전에 구매 시간보다 오래 걸리는 사람이 있어서, 그때는 타이머를 멈춥니다.`,
      learned: '미리 만났다고 해서 익힌 것은 아닙니다. 이렇게 해서 라운드를 더 이기는지는 아직 아무도 재 보지 않았습니다.',
      length: '연습하는 라운드 수',
      rounds: (n) => `${n}라운드`,
      evening: '전날 저녁',
      met: '다음 경기에서 나온 것 중 미리 만난 비율',
      any: '아무 팀과 한 연습 경기',
      similar: '요원 구성이 가장 비슷한 다섯 팀 중 한 팀과 한 연습 경기',
      best: '그런 팀의 가장 좋은 라운드를 실수 없이 했을 때',
      friends: (done) => (done === 1 ? '친구 다섯이 지시를 모두 지켰을 때' : `친구 다섯이 지시의 ${percent(done)}를 지켰을 때`),
      film: '라운드를 고르는 영상에 있는 모든 것',
      note: (similar, best) =>
        `나란히 비교하면 지시의 70%를 지킨 친구들이 비슷한 팀과의 연습 경기보다 ${(similar.met * 100).toFixed(1)}%p(± ${(similar.within * 100).toFixed(1)}), 그런 팀의 가장 좋은 라운드보다 ${(best.met * 100).toFixed(1)}%p(± ${(best.within * 100).toFixed(1)}) 더 많이 보여 줍니다.`,
    },

    briefs: {
      title: (miss, of) => `Cloud9 상대 팀 리포트: 예상한 횟수는 평균 ${of}회, 실제와의 차이는 평균 ${miss}회입니다`,
      all: (n, said, did) =>
        `Cloud9, Cloud9 GC 팀이 만난 상대 팀의 리포트 중 습관이 나올 기회가 있었던 ${n}개입니다. 잘 맞은 날도, 빗나간 날도 모두 보여 줍니다. 예상보다 많이 나온 경기와 적게 나온 경기가 서로 상쇄되어, 모두 합하면 예상은 ${number(said)}회, 실제는 ${number(did)}회입니다. 하나를 열어 라운드마다 실제 경기와 비교해 보세요.`,
      others: (n, unseen) =>
        `나머지 ${n}개 리포트에는 셀 것이 없습니다. 그중 ${unseen}개는 그 팀이 그 맵들에서 치른 지난 경기가 자료에 없었습니다. 나머지는 번호를 붙일 만한 습관이 없었거나, 있어도 그 요원이 나오지 않았습니다. 한 팀이 하는 행동은 대개 다른 팀도 모두 하는 행동이고, 그럴 때는 리포트에 그렇게 적습니다.`,
      opponent: '상대 팀',
    },

    repeats: {
      title: (worse, of) => `팀에 관한 질문 ${of}개 중 ${worse}개에서는 지난 기록의 비율보다 리그 평균이 더 정확했습니다`,
      chance: (worse, of, places) =>
        `12라운드 중 8라운드에서 나온 행동에는 습관과 우연이 섞여 있고, 다시 나오는 것은 습관뿐입니다. 횟수만 세어서는 둘을 구별할 수 없습니다. 질문 ${worse}개에서는 상대를 평균적인 팀으로 보고 준비하는 편이 더 나았고, 그 차이는 우연만으로 설명하기 어렵습니다. 모든 팀을 두고 ${of}가지 질문을 따져 봤고, 그중 ${places}개는 라운드의 어느 순간에 선수가 어디에 있는지를 묻는 질문입니다.`,
      evening:
        '이 목록의 위쪽은 시간을 들여 준비할 만합니다. 아래쪽은 그렇지 않습니다. 어느 사이트를 얼마나 빨리 공격하는지, 누가 가장 먼저 죽는지, 오퍼레이터가 어디에 있는지는 경기마다 바뀝니다.',
      scale: (forecast, film) =>
        `막대는 리그 평균으로 예상할 때의 오차(브라이어 점수)${JOIN}가 몇 % 줄어드는지를 나타냅니다. 0이면 리그 평균과 같고, 오른쪽으로 길수록 더 잘 맞힌 것입니다. ‘선수가 고르는 요원’${JOIN}은 막대가 너무 길어 그래프에 넣지 않았습니다. 예상은 ${percent(forecast)}, 지난 기록은 ${percent(film)}입니다.`,
      label: '경향마다 Déjà Vu의 예상과 지난 기록에서 센 비율이 다음 경기를 리그 평균보다 얼마나 더 잘 맞혔는지 나타냈습니다.',
      head: ['경향', '예상', '지난 기록'],
      worse: '더 못 맞힘',
      better: '리그 평균보다 잘 맞힘',
      no: '다음 경기로 이어지지 않음',
      tip: (title, forecast, film) => `${title}: 예상 ${forecast}, 지난 기록 ${film}`,
      question,
    },

    fade: {
      title: '수비 선수를 분석한 내용은 라운드 시작 30초 뒤면 거의 쓸모가 없습니다',
      why: '팀은 늘 하던 대로 라운드를 시작하고, 그 뒤에는 상황에 맞춰 움직입니다. 상대 분석은 라운드 초반에 효과가 있습니다. 이 도구가 살펴보는 것도 그 시간입니다. 그래프는 리그 평균으로 예상할 때보다 오차가 몇 % 줄어드는지를 나타냅니다. 0%면 리그 평균과 같습니다.',
      label: '수비 선수의 위치를 리그 평균보다 얼마나 잘 맞히는지 라운드 시작 후 시간별로 나타냈습니다. 20초가 되면 절반으로 줄고 30초에는 거의 사라집니다.',
      site: '수비 선수가 지키는 사이트',
      place: '정확히 서 있는 위치',
      into: '라운드 시작 후',
      seconds: (n) => `${n}초`,
    },

    honesty: {
      title: (said, was) => `지난 기록에서 ${percent(said)}였던 습관이 다음 경기에서는 평균 ${percent(was)}였습니다`,
      why: '그래서 지난 기록의 비율은 모두 리그 평균에 가깝게 조정합니다. 기록이 적으면 많이, 많으면 조금 조정합니다. 얼마나 조정할지는 이전 경기에서 배웁니다. 그렇게 나온 숫자는 그대로 받아들여도 됩니다.',
      label: '경기 전에 제시한 값과 그 경기에서 실제로 나온 비율을 비교했습니다. Déjà Vu의 예상은 대각선을 따라가고, 지난 기록에서 센 비율은 그 아래에 있습니다.',
      head: ['경기 전에 제시한 값', '실제 비율(Déjà Vu의 예상)', '실제 비율(지난 기록)'],
      between: (low, high) => `${low}~${high}%`,
      x: '경기 전에 제시한 값',
      y: '실제로 나온 비율',
      tip: (line, said, was, n) => `${line} ${percent(said)}, 실제로는 ${number(n)}번 중 ${percent(was)}`,
    },

    purse: {
      title: (full, eco) => `같은 습관도 전체 구매 라운드에서는 ${percent(full)}, 절약 라운드에서는 ${percent(eco)}`,
      why: '스킬은 크레드(게임 돈)로 사기 때문에 가진 돈에 따라 확률이 달라집니다. 습관 목록 위에서 라운드 종류를 고르면 리포트가 그에 맞게 바뀝니다. 경기 중에 절약 라운드에서 함정이 보이지 않아도 그 습관의 확률은 거의 내려가지 않습니다.',
      again: (afterLoss, afterWin) =>
        `졌다고 습관을 멈추지는 않습니다. 전체 구매 라운드에서 나온 습관이 다음 전체 구매 라운드에 다시 나온 비율은 진 라운드 뒤에 ${percent(afterLoss)}, 이긴 라운드 뒤에 ${percent(afterWin)}였습니다.`,
      knowing: '라운드 종류를 알 때의 예상',
      say: '예상',
      round: '라운드 종류',
      rounds: '라운드',
      note: (said) =>
        `팀 전체의 장비 금액으로 나눴습니다. 10,000크레드 미만이면 절약(이코), 18,000크레드 미만이면 부분 구매(하프바이), 그 이상이면 전체 구매(풀바이)입니다. 라운드 종류를 가리지 않으면 리포트의 예상은 평균 ${percent(said)}였습니다.`,
    },

    answers: {
      title: (asked) => `수비 장치가 있는 곳을 공격하면 불리한지 ${asked}가지로 시험했지만, 증명된 것은 사이퍼뿐입니다`,
      cypher: (a, asked) =>
        `시작 35초 안에 사이트에 들어간 공격은 그곳에 사이퍼의 수비 장치(세팅)${JOIN}가 있으면 ${number(a.intoRounds)}라운드 중 ${percent(a.into)}를 이겼고, 다른 곳에 있으면 ${number(a.awayRounds)}라운드 중 ${percent(a.away)}를 이겼습니다. 같은 맵의 같은 사이트끼리 비교하면 차이는 ${whole(a.gain)}%p입니다(95% 신뢰 구간 ${whole(a.high)}~${whole(a.low)}%p). ${asked}가지를 시험하면 우연히 효과가 있어 보이는 결과도 나오기 마련입니다. 그래서 여러 가지를 한꺼번에 시험한 점을 보정해도(다중 비교 보정) 효과가 남고, 기간을 앞뒤 절반으로 나눠도 두 기간 모두에서 나타난 결과만 인정했습니다.`,
      ownMap: '리포트에는 그 경기 전까지의 기록으로 계산한 해당 맵의 값을 씁니다. 그래서 여기 적힌 값과 다를 수 있습니다.',
      lines: (low, high) =>
        `기준 두 가지는 직접 정했습니다. 빠른 공격은 35초까지, 전체 구매는 18,000크레드부터입니다. 기준을 다르게 잡아도 불리한 정도는 ${whole(low)}~${whole(high)}%p입니다.`,
      hunches: (thin, beaten) =>
        `그럴듯한 추측 두 가지도 통과하지 못했습니다. 첫째, 상대 팀이 다른 팀보다 덜 지킬 것으로 예상한 사이트를 공격하기: 승률 차이 ${effect(thin)}. 둘째, 이전 경기에서 같은 스킬이 있을 때 평소보다 더 자주 뚫린 사이트를 공격하기: 승률 차이 ${effect(beaten)}. 둘째는 좋아 보이지만, 질문이 이렇게 많으면 이 정도 차이는 우연과 구별하기 어렵습니다. 그래서 리포트는 수비 장치를 놓고도 진 라운드를 보여 줄 뿐, 어디를 공격하라고 말하지 않습니다.`,
      trial: (live, printed) =>
        `리포트가 있었다면 불리한 공격을 피하는 데 도움이 되었을까요? 경기 중에 계속 갱신한 리포트에서 수비 장치가 놓일 확률이 50% 이상이던 사이트에서는, 빠른 공격의 승률이 같은 사이트의 다른 경우보다 ${whole(live.gain)}%p 낮았습니다(${whole(live.high)}~${whole(live.low)}%p, ${number(live.rounds)}라운드). 전날 인쇄한 리포트로 계산하면 ${whole(printed.gain)}%p이지만, ${number(printed.rounds)}라운드는 증명하기에 너무 적습니다.`,
      label: (n, proven) =>
        `수비 장치가 있는 곳을 공격할 때 라운드 승리 확률이 얼마나 달라지는지를 나타낸 범위 ${n}개. 그중 증명된 것은 ${proven}개이며, 모두 사이퍼가 놓은 것을 첫 35초 안에 공격한 경우입니다. 0보다 뚜렷하게 낮고, 기간을 앞뒤 절반으로 나눠도 두 기간 모두에서 그렇게 나타났습니다.`,
      head: ['공격한 곳에 있던 것', '차이(%p)', '95% 신뢰 구간', '있는 곳을 공격한 라운드', '없는 곳을 공격한 라운드'],
      setup: (id, when) => `${agentOf(id)} 수비 장치, ${tempo(when)}`,
      ability: (id, when) => `${fullAbilityOf(id)}, ${tempo(when)}`,
      range: (low, high) => `${points(low)}~${points(high)}`,
      costs: '공격에 불리',
      wins: '공격에 유리',
      tip: (a, n) => `${effect(a)}, ${number(n)}라운드`,
    },

    honest: {
      title: '정직하게 검증하려고 지킨 것',
      peeking: ['미리 보지 않기', '코드는 이미 치른 경기를 날짜순으로 하나씩 따라갑니다. 어떤 경기의 예상은 그 경기가 기록에 들어가기 전에만 나오며, 다른 방법으로는 예상을 얻을 수 없습니다.'],
      tuning: (first, from, graded) => [
        '시험 문제로 배우지 않기',
        `${date(from)} 전에 치른 ${first}경기는 배우는 데만 썼습니다. 그 뒤로는 배우는 값을 모두, 여섯 시점마다 그때까지 치른 경기로 다시 계산했습니다. 스킬을 자주 쓰는 위치가 맵의 어디인지도 그때마다 다시 찾았습니다. 채점한 것은 처음 ${first}경기 뒤에 치른 ${graded}경기뿐입니다.`,
      ],
      hand: [
        '직접 정한 것',
        '몇 초까지를 빠른 공격으로 볼지, 얼마부터를 전체 구매로 볼지, 두 함정이 얼마나 가까우면 같은 위치로 볼지입니다. 데이터를 보면서 정했습니다. 이 값을 바꿔도 결과가 거의 달라지지 않는다는 것은 방법 설명서에 적었습니다.',
      ],
      code: ['화면에서도 같은 코드', '경기 중에 라운드마다 예상을 고치는 코드는 여기서 채점한 Kotlin 엔진을 JavaScript로 변환한 것입니다.'],
      data: (r) => [
        '데이터',
        `${date(r.from)}부터 ${date(r.to)}까지 ${r.teams}개 팀의 ${number(r.matches)}경기(맵 ${number(r.games)}판), ${number(r.rounds)}라운드, 스킬 사용 ${number(r.casts)}회입니다. 이 웹사이트에는 Cloud9, Cloud9 GC 팀과 그 상대 팀의 경기만 있습니다.`,
      ],
      open: '리포트 열기',
      readCode: '코드 보기',
      readMethod: '방법 설명서 보기(영어)',
      credits:
        '경기 데이터 제공: GRID. © GRID eSports GmbH, Riot Games. Cloud9 x JetBrains 해커톤을 위해 팬이 만든 프로젝트이며, Riot Games, Cloud9, JetBrains, GRID가 보증하지 않습니다. 맵 그림은 게임 파일이 아니라 선수들이 지나간 자리로 그렸습니다.',
      licenses: '라이선스:',
      libraries: '라이브러리',
      typeface: '글꼴',
    },
  },
}

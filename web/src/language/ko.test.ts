import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { spot } from '../test/made-up'
import { en, KITS } from './en'
import { ko } from './ko'

/** What a reader sees: without the characters that only keep words on one line. */
const plain = (text: string) => text.replaceAll('\u00a0', ' ').replaceAll('\u2060', '')
const korean = /^[가-힣]/

describe('Korean', () => {
  it('has a word for everything that has one in English', () => {
    for (const [agent, kit] of Object.entries(KITS)) {
      expect(ko.agent(agent), agent).toMatch(korean)
      for (const ability of Object.keys(kit)) expect(ko.fullAbility(ability)).toBe(`${ko.agent(agent)} ${ko.ability(ability)}`)
    }
    for (const agent of ['hush', 'iso', 'miks', 'veto', 'waylay']) expect(ko.agent(agent), agent).toMatch(korean)
    for (const map of ['abyss', 'ascent', 'bind', 'breeze', 'corrode', 'fracture', 'haven', 'icebox', 'lotus', 'pearl', 'split', 'sunset']) expect(ko.map(map)).toMatch(korean)
  })

  it('keeps the English name of what came into the game later', () => {
    expect(ko.agent('nobody')).toBe('Nobody')
    expect(ko.ability('new-thing')).toBe('new thing')
    expect(plain(ko.place('A Moat'))).toBe('A Moat')
    expect(ko.habit.notPicked('nobody')).toBe('이번에는 Nobody을(를) 고르지 않음')
  })

  it('ends its words by their last sound', () => {
    expect(ko.habit.notPicked('omen')).toBe('이번에는 오멘을 고르지 않음')
    expect(ko.habit.notPicked('viper')).toBe('이번에는 바이퍼를 고르지 않음')
    expect(plain(ko.habit.why(0.9, 12, 'omen', 0.8))).toContain('오멘으로 치른')
    expect(plain(ko.habit.why(0.9, 12, 'viper', 0.8))).toContain('바이퍼로 치른')
    const cost = (into: string) => [ko.cost.holds, ko.cost.luck].map((say) => say(into, -0.16, -0.2, -0.1, 900))
    expect(cost(ko.cost.all('cypher'))).toEqual([expect.stringContaining('사이퍼의 수비 장치가 있으면'), expect.stringContaining('사이퍼의 수비 장치와 마주친')])
    expect(cost(ko.cost.one('trapwire'))).toEqual([expect.stringContaining('사이퍼 함정이 있으면'), expect.stringContaining('사이퍼 함정과 마주친')])
  })

  it('says what the headline hangs on, for one player and for two', () => {
    const [viper, omen] = [{ who: 'skuba', agent: 'viper', pick: 0.6 }, { who: 's0m', agent: 'omen', pick: 0.7 }]
    expect(plain(ko.brief.if([viper]))).toBe('skuba 선수가 바이퍼를 고를 때의 예상입니다(고를 확률 60%).')
    expect(plain(ko.brief.if([viper, omen]))).toBe('skuba 선수가 바이퍼를(확률 60%), s0m 선수가 오멘을(확률 70%) 고를 때의 예상입니다.')
  })

  it('does not set a forecast against film that says the same', () => {
    expect(plain(ko.habit.why(0.5, 24, 'vyse', 0.3))).toBe('지난 기록에서는 50%였지만(바이스로 치른 24라운드), 경기 전 예상은 30%입니다.')
    expect(plain(ko.habit.why(0.713, 24, undefined, 0.709))).toBe('지난 기록에서는 71%였고(24라운드), 경기 전 예상도 71%입니다.')
  })

  it('names a place like the game does', () => {
    expect(plain(ko.place('B Site'))).toBe('B 사이트')
    expect(plain(ko.place('Mid Courtyard'))).toBe('중앙 안뜰')
    expect(plain(ko.place('A Lobby near A Root, left'))).toBe('A 로비의 A 뿌리 쪽(왼쪽)')
  })

  it('says where first, and then what', () => {
    expect(plain(ko.habit.full(spot()))).toBe('B 사이트에서 바이퍼 벽')
    expect(plain(ko.habit.full(spot({ agent: 'cypher', what: 'trapwire', place: 'A Main' })))).toBe('A 메인에 사이퍼 함정')
    const plant = (place: string) => plain(ko.habit.full(spot({ family: 'plant-spot', agent: undefined, what: 'C', place })))
    expect(plant('C Site')).toBe('C 사이트에 스파이크 설치')
    expect(plant('C Site near C Window')).toBe('C 사이트의 C 창문 쪽에 스파이크 설치')
    expect(plant('C Long near C Lobby, left')).toBe('C 사이트의 C 긴 길 쪽(C 로비 근처, 왼쪽)에 스파이크 설치')
  })

  it('knows every question of the pipeline, also those about a moment', () => {
    const ask = ko.proof.repeats.question
    expect(ask('guards-0', '?')).toBe('수비 선수가 지키는 사이트(시작할 때)')
    expect(ask('defense-operator-10', '?')).toBe('오퍼레이터의 위치(10초 뒤)')
    expect(ask('plant-spot', '?')).toBe('스파이크를 설치하는 곳')
    expect(ask('a-new-one', 'A new one')).toBe('A new one')
  })

  it('says the same numbers as English', () => {
    const numbers = (text: string) => (text.match(/\d+(?:,\d{3})*/g) ?? []).toSorted()
    const same = (say: (t: typeof en) => unknown) => {
      const [english, korean] = [en, ko].map((t) => {
        const said = say(t)
        return numbers(typeof said === 'string' ? said : renderToStaticMarkup(said as never))
      })
      expect(korean).toEqual(english)
    }
    const bold = (text: string | number) => String(text)
    same((t) => t.habit.fate('attacks', [{ site: 'A', won: 4, rounds: 10 }, { site: 'B', won: 0, rounds: 5 }], bold))
    same((t) => t.habit.lost(8, 26, false))
    same((t) => t.brief.watchOf(6, 65, 7, 84, false))
    same((t) => t.brief.watchOf(6, 65, 7, 84, true))
    same((t) => t.habit.expect(6, 11, 12))
    same((t) => t.setups.sum(0.6, -0.11, 'C'))
    same((t) => t.cost.elsewhere('…', -0.06, -0.14, 0.03, 1059))
    same((t) => t.replay.round({ number: 5, money: 3, site: 'A', clock: '1:05', won: true }, 'NRG', false))
    same((t) => t.proof.briefs.all(9, 219, 220))
    same((t) => t.proof.briefs.others(9, 5))
    same((t) => t.proof.evenings.title(0.355, 0.7, 0.269))
  })
})

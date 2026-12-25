import { describe, expect, it } from 'vitest'
import type { Seat } from '../data/types'
import { en } from '../language/en'
import { ko } from '../language/ko'
import { standInFor } from '../rehearsal'
import { RATE, wav } from './mixer'
import { bigWords, cut, placesOf, wordsOf } from './words'

const seat: Seat = {
  agent: 'viper',
  player: 'Nobody',
  start: { label: 'C Link', x: 0, y: 0 },
  setUp: [{ what: 'poison-cloud', place: 'B Site', x: 0, y: 0 }],
  orders: [
    { at: 0, place: 'C Site', towards: 'C Long', x: 300, y: 0, way: [0, 0, 300, 0] },
    { at: 8, place: 'C Garage', x: 900, y: 0, way: [300, 0, 900, 0] },
    { at: 20, what: 'snake-bite', place: 'C Garage', x: 900, y: 0 },
  ],
  leftOut: 0,
}
const it_ = standInFor(seat)
const plain = (text: string) => text.replaceAll('\u00a0', ' ').replaceAll('\u2060', '')
const say = (phrases: { name: string }[], t = en) => phrases.map((p) => plain(wordsOf(p.name, placesOf([seat]), t)))

describe('what the voice says', () => {
  it('is also there to read', () => {
    expect(say(it_.setUpPhrases())).toEqual(['From B Site', 'Orb', 'Wait at C Link', 'When it starts', 'Move towards C Long'])
    expect(say(it_.roundPhrases())).toEqual(['Go to C Garage', 'Molly', 'Three', 'Two', 'One', 'Now', 'Now play freely'])
  })

  it('has its Korean words, with the right endings', () => {
    expect(say(it_.setUpPhrases(), ko)).toEqual(['B 사이트에서', '연막', 'C 연결부에서 기다리세요', '시작하면', 'C 긴 길 쪽으로 가세요'])
    expect(say(it_.roundPhrases(), ko)).toEqual(['C 차고로 가세요', '뱀 이빨', '셋', '둘', '하나', '지금', '이제 마음대로 하세요'])
    expect(plain(ko.order.walk(ko.place('C Window')))).toBe('C 창문으로 가세요')
    expect(plain(ko.order.walk(ko.place('A Alley')))).toBe('A 골목으로 가세요')
    expect(plain(ko.order.walk(ko.place('A Long')))).toBe('A 긴 길로 가세요')
  })

  it('counts down in large letters what they have to use', () => {
    const [towards, walk, molly] = seat.orders
    expect([towards!, walk!, molly!].map((o) => plain(bigWords(o, 9, en)))).toEqual(['Move towards C Long', 'Go to C Garage', 'Molly'])
    expect([3, 1, 0, -1].map((left) => bigWords(molly!, left, en))).toEqual(['3', '1', 'Now', 'Now'])
    expect(plain(bigWords(walk!, 1, en))).toBe('Go to C Garage')
  })

  it('can be cut into parts that begin at once', () => {
    const [from, orb] = cut(it_.setUpPhrases(), 0, 2)
    expect(from).toMatchObject({ name: 'from/b-site', from: 0 })
    expect(orb!.from).toBeGreaterThan(0.5)
    expect(cut(it_.setUpPhrases(), 2)[0]).toMatchObject({ name: 'wait/c-link', from: 0 })
    expect(cut(it_.setUpPhrases(), 99)).toEqual([])
  })
})

describe('a sound file', () => {
  it('has a header that players understand, and one number for each sample', () => {
    const file = new DataView(wav(new Float32Array([0, 1, -1, 2])))
    const text = (at: number) => String.fromCharCode(...[0, 1, 2, 3].map((i) => file.getUint8(at + i)))
    expect([text(0), text(8), text(12), text(36)]).toEqual(['RIFF', 'WAVE', 'fmt ', 'data'])
    expect(file.getUint32(24, true)).toBe(RATE)
    expect(file.getUint32(40, true)).toBe(8)
    expect([0, 1, 2, 3].map((i) => file.getInt16(44 + 2 * i, true))).toEqual([0, 32767, -32767, 32767])
  })
})

import { describe, expect, it } from 'vitest'
import { CutOff } from '../data/load'
import { RULES } from '../rehearsal'
import { AGENTS, canPlace, canUse, canWalk, changed, deckOf, empty, going, isSame, kitOf, lineOf, open, placing, recast, START, turned, without, type Draft, type Part } from './draft'

const HAVEN = 'haven.defense~viper_.b-site.toxic-screen_.c-link_70.c-garage_220..snake-bite~sova_.c-site~omen_.b-back~killjoy_.a-link~kay-o_.a-site'
const viper = (draft: Draft) => draft.parts[0]!
/** What stays when the numbers of the lines are left out. They are other ones every time. */
const plain = (part: Part) => JSON.parse(JSON.stringify(part, (key, value: unknown) => (key === 'id' ? undefined : value))) as unknown

describe('a round that somebody is writing', () => {
  it('is read from an address, and goes back into the same one', () => {
    const draft = open(`~${HAVEN}`, '')
    expect(draft).toMatchObject({ map: 'haven', side: 'defense' })
    expect(draft.parts.map((p) => p.agent)).toEqual(['viper', 'sova', 'omen', 'killjoy', 'kay/o'])
    expect(plain(viper(draft))).toEqual({
      agent: 'viper',
      setUp: [{ what: 'toxic-screen', place: 'b-site' }],
      start: 'c-link',
      orders: [{ at: 7, place: 'c-garage' }, { at: 22, what: 'snake-bite' }],
    })
    expect(deckOf(draft)).toBe(`~${HAVEN}`)
  })

  it('begins with an example, or with nothing on the map that somebody asks for', () => {
    expect(deckOf(open('', HAVEN))).toBe(`~${HAVEN}`)
    const lotus = open('lotus.attack', HAVEN)
    expect(lotus).toMatchObject({ map: 'lotus', side: 'attack' })
    expect(lotus.parts).toHaveLength(5)
    for (const part of lotus.parts) expect(part).toMatchObject({ setUp: [], start: 'attacker-spawn', orders: [] })
    expect(open('split', HAVEN)).toMatchObject({ map: 'split', side: 'defense' })
    expect(() => open('~haven', HAVEN)).toThrow(CutOff)
  })

  it('always has five seats, and a place for each of them to wait', () => {
    const draft = open('~haven.defense~sova_.c-site.recon-bolt', '')
    expect(draft.parts).toHaveLength(5)
    expect(new Set(draft.parts.map((p) => p.agent)).size).toBe(5)
    expect(draft.parts[0]).toMatchObject({ agent: 'sova', start: 'c-site' })
  })

  it('stops where it would be too much for one person', () => {
    let part = empty('haven', 'defense', ['viper']).parts[0]!
    while (canPlace(part)) part = placing(part)
    while (canWalk(part) || canUse(part)) part = going(part)
    expect(part.setUp).toHaveLength(RULES.mostSetUps)
    expect(part.setUp.slice(0, 3).map((l) => l.what)).toEqual(kitOf('viper'))
    expect(part.orders.filter((l) => !l.what)).toHaveLength(RULES.mostMoves)
    expect(part.orders.filter((l) => l.what)).toHaveLength(RULES.mostUses)
    // They walk somewhere, use something there, and walk on.
    expect(part.orders.map((l) => Boolean(l.what))).toEqual([false, true, false, true, false, true])
    expect(part.orders.every((l) => l.at! <= RULES.ends)).toBe(true)
  })

  it('stays in the order in which things happen', () => {
    const part = viper(open(`~${HAVEN}`, ''))
    const [walk, molly] = part.orders
    const later = changed(part, walk!.id, { at: 25 })
    expect(later.orders.map((l) => l.id)).toEqual([molly!.id, walk!.id])
    expect(changed(part, START, { place: 'b-back' })).toMatchObject({ start: 'b-back', orders: part.orders })
    expect(changed(part, molly!.id, { place: undefined, what: 'poison-cloud' }).orders[1]).toMatchObject({ at: 22, what: 'poison-cloud' })
    expect(without(part, part.setUp[0]!.id).setUp).toEqual([])
  })

  it('knows which line the check is talking about', () => {
    const part = viper(open(`~${HAVEN}`, ''))
    expect([0, 1, 2, 3].map((n) => lineOf(part, n))).toEqual([part.setUp[0]!.id, START, part.orders[0]!.id, part.orders[1]!.id])
  })

  it('leaves out a walk that leads nowhere yet', () => {
    const draft = open(`~${HAVEN}`, '')
    const part = going(viper(draft))
    const more = { ...draft, parts: [part, ...draft.parts.slice(1)] }
    expect(part.orders.map((l) => [l.at, l.what ?? l.place])).toEqual([[7, 'c-garage'], [22, 'snake-bite'], [28, undefined]])
    expect(isSame(more, draft)).toBe(true)
    const [walk, molly, next] = part.orders
    const early = { ...part, orders: [next!, walk!, molly!] }
    expect(lineOf(early, 3)).toBe(molly!.id)
    expect(deckOf({ ...draft, parts: [changed(part, next!.id, { place: 'c-site' })] })).toBe('~haven.defense~viper_.b-site.toxic-screen_.c-link_70.c-garage_220..snake-bite_280.c-site')
  })

  it('comes in at the other end when it is about the other side', () => {
    const lotus = turned(empty('lotus', 'attack'), 'defense')
    expect(lotus.side).toBe('defense')
    expect(lotus.parts.map((p) => p.start)).toEqual(Array(5).fill('defender-spawn'))
    expect(viper(turned(open(`~${HAVEN}`, ''), 'attack')).start).toBe('c-link')
  })

  it('gives another agent their own abilities, and nobody an agent that somebody else has', () => {
    const draft = open(`~${HAVEN}`, '')
    const breach = recast(draft, 0, 'breach')
    expect(viper(breach).setUp[0]).toMatchObject({ what: 'fault-line', place: 'b-site' })
    expect(viper(breach).orders.map((l) => l.what)).toEqual([undefined, 'flashpoint'])
    const swapped = recast(draft, 0, 'sova')
    expect(swapped.parts.map((p) => p.agent)).toEqual(['sova', 'viper', 'omen', 'killjoy', 'kay/o'])
    // The voice has no words for what this one carries.
    const iso = viper(recast(draft, 0, 'iso'))
    expect(plain(iso)).toEqual({ agent: 'iso', setUp: [], start: 'c-link', orders: [{ at: 7, place: 'c-garage' }] })
    expect(canPlace(iso) || canUse(iso)).toBe(false)
    expect(going(iso).orders.at(-1)!.what).toBeUndefined()
    expect(AGENTS).toContain('kay/o')
  })
})

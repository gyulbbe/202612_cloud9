import type { ReactNode } from 'react'

/** What a language is told, so that it can put the words in its own order. */

/** Agent by agent, what an ability is called. */
export type Kits = Record<string, Record<string, string>>

export const byAbility = (kits: Kits) =>
  new Map(Object.entries(kits).flatMap(([agent, kit]) => Object.entries(kit).map(([id, word]) => [id, { agent, word }] as const)))

/** A player and an agent that they may pick. */
export interface MayPick {
  who: string
  agent: string
  pick: number
}

/** Whose attacks are counted: everybody's against them, or their own. */
export type Attacker = 'attacks' | 'we' | 'they'

/** Rounds that the attack won, on one site or on all of them. */
export interface Won {
  site?: string
  won: number
  rounds: number
}

/** Before or after this second of the round. */
export interface Tempo {
  early: boolean
  seconds: number
}

/** Puts some words of a sentence in bold, or makes a link of them. The language decides where they go. */
export type Strong = (text: string | number) => ReactNode

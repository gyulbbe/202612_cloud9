import type { Index, Side } from '../data/types'
import { deckHref, writeHref } from '../data/view'
import { useLanguage } from '../language/Languages'
import { DEALT, minutesOf } from '../rehearse/deck'

interface Props {
  index: Index
  map: string
  side: Side
  /** The rehearsal for this side of the map. Missing when there is too little film for one. */
  name?: string
}

/** From reading about them to playing against them. Where that is not possible, it says why, and what is. */
export function Rehearse({ index, map, side, name }: Props) {
  const t = useLanguage()
  if (name && index.rehearsals.includes(name)) {
    return (
      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden">
        <a href={deckHref('rehearse', name)} className="bg-you text-ink rounded-full px-5 py-2.5 text-[17px] font-extrabold hover:brightness-105">
          {t.rehearse.button}
        </a>
        <span className="text-ink-2 max-w-64 text-sm">{t.rehearse.about(DEALT, minutesOf(DEALT))}</span>
      </p>
    )
  }
  const link = 'text-ink font-semibold underline'
  return (
    <p className="text-ink-2 mt-3 text-sm print:hidden">
      {name ? (
        <>
          {t.rehearse.elsewhere}{' '}
          {eveningsOf(index).map(({ deck, team, map }, i) => (
            <span key={deck}>
              {i > 0 && ' · '}
              <a href={deckHref('rehearse', deck)} className={link}>
                {t.rehearse.one(index.names[team]!, map)}
              </a>
            </span>
          ))}
          .
        </>
      ) : (
        t.rehearse.tooFew
      )}{' '}
      {t.rehearse.yourself((words) => (
        <a href={writeHref(`${map}.${side}`)} className={link}>
          {words}
        </a>
      ))}
    </p>
  )
}

/** One rehearsal for every team and map. Of several, the last in the list wins: the next match, and defending. */
function eveningsOf({ rehearsals }: Index) {
  const all = rehearsals.map((deck) => {
    const [, team, map] = deck.split('-') as [string, string, string]
    return { deck, team, map }
  })
  return [...new Map(all.map((one) => [`${one.team} ${one.map}`, one])).values()]
}

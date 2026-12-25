import type { Index, Side } from '../data/types'
import { deckHref } from '../data/view'
import { useLanguage } from '../language/Languages'
import { DEALT, minutesOf } from '../rehearse/deck'

interface Props {
  index: Index
  /** The rehearsal for this side of the map. Missing when there is too little film for one. */
  name?: string
  /** Whether there is any habit to rehearse. */
  any: boolean
}

/** From reading about them to playing against them. */
export function Rehearse({ index, name, any }: Props) {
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
  if (!any) return null
  return (
    <p className="text-ink-2 mt-3 text-sm print:hidden">
      {name ? (
        <>
          {t.rehearse.elsewhere}{' '}
          {index.rehearsals.map((r, i) => {
            const [match, team, map, side] = r.split('-') as [string, string, string, Side]
            const day = index.fixtures.find((f) => f.id === match)?.date
            return (
              <span key={r}>
                {i > 0 && ' · '}
                <a href={deckHref('rehearse', r)} className="text-ink font-semibold underline">
                  {t.rehearse.one(index.names[team]!, map, side)}
                </a>
                {day ? ` (${t.date(day)})` : ''}
              </span>
            )
          })}
        </>
      ) : (
        t.rehearse.tooFew
      )}
    </p>
  )
}

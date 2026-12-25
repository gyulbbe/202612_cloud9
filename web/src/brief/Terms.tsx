import type { RefObject } from 'react'
import { useLanguage } from '../language/Languages'

/** The words of the game for everybody who does not play it. Paper cannot be unfolded. */
export function Terms({ at }: { at?: RefObject<HTMLDetailsElement | null> }) {
  const { title, list } = useLanguage().brief.terms
  return (
    <details ref={at} className="mt-5 scroll-mt-5 text-sm print:hidden">
      <summary className="cursor-pointer font-semibold">{title}</summary>
      <dl className="mt-1.5 space-y-2">
        {list.map(([word, meaning]) => (
          <div key={word}>
            <dt className="font-bold">{word}</dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

import { useLanguage } from '../language/Languages'
import type { WrittenRound } from './written'

/** What a person could not do in a round that somebody wrote, line by line. */
export function Flaws({ flaws }: { flaws: NonNullable<WrittenRound['flaws']> }) {
  const t = useLanguage()
  return (
    <section className="border-you mt-5 border-l-4 pl-4">
      <h2 className="text-[17px] font-bold">{t.rehearse.flaws}</h2>
      <ul className="text-mist mt-1 space-y-1 text-[15px]">
        {flaws.map((f, i) => (
          <li key={i}>
            <span className="text-cloud font-semibold">{t.rehearse.line(f.agent, f.line + 1)}</span> {t.rehearse.flaw(f)}
          </li>
        ))}
      </ul>
    </section>
  )
}

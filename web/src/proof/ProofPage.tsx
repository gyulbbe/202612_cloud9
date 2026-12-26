import type { ReactNode } from 'react'
import { Terms } from '../brief/Terms'
import { useData } from '../data/load'
import type { Index, LeagueRecord, Verdict } from '../data/types'
import { percent } from '../data/words'
import { LanguageSwitch, useLanguage } from '../language/Languages'
import { Wordmark } from '../ui/Wordmark'
import { Answers } from './Answers'
import { Briefs } from './Briefs'
import { Evenings, shownBy, USUAL } from './Evenings'
import { Fade } from './Fade'
import { Honesty } from './Honesty'
import { Matches } from './Matches'
import { Purse } from './Purse'
import { Repeats } from './Repeats'

const REPO = 'https://github.com/gyulbbe/202612_cloud9'

export function ProofPage({ index }: { index: Index }) {
  const { proof: t, page, verdicts, number } = useLanguage()
  const r = useData<LeagueRecord>('record.json')
  const lock = r.words[0]!
  /** Only where luck is not a likely excuse. */
  const worse = r.families.filter((f) => f.film + f.filmWithin < 0).length
  /** Their ids end in the second they ask about. */
  const places = r.families.filter((f) => /-\d+$/.test(f.id)).length
  const [thin, beaten] = r.hunches
  const family = (id: string) => r.families.find((f) => f.id === id)!
  const best = r.answers.find((a) => a.proven)!
  const briefs = index.scores.filter((s) => !index.home.includes(s.team))
  const opponents = briefs.filter((s) => s.expected > 0)
  const others = briefs.filter((s) => !s.expected)
  const sum = (key: 'expected' | 'actual') => Math.round(opponents.reduce((n, s) => n + s[key], 0))
  const miss = opponents.reduce((n, s) => n + Math.abs(s.expected - s.actual), 0) / opponents.length
  const kind = (money: string) => r.money.find((m) => m.money === money)!
  const redrawn = [...r.lines, ...r.buys].map((l) => Math.abs(l.gain))
  const evening = r.practice.sizes[0]!

  return (
    <main className="min-h-full">
      <Claim
        first
        title={t.lock.title(lock.was)}
        chart={
          <>
            <Matches grades={r.grades} home={index.home} names={index.names} />
            <table className="mt-8 w-full max-w-xl">
              <thead>
                <tr className="text-ink-2 text-left text-[13px]">
                  <th className="py-1.5 font-medium">{t.lock.word}</th>
                  <th className="py-1.5 text-right font-medium">{t.lock.filmSaid}</th>
                  <th className="py-1.5 text-right font-medium">{t.said}</th>
                  <th className="py-1.5 text-right font-medium">{t.happened}</th>
                  <th className="py-1.5 text-right font-medium">{t.lock.habits}</th>
                </tr>
              </thead>
              <tbody>
                {r.words.map((w) => (
                  <tr key={w.word} className="border-line border-t text-lg">
                    <th scope="row" className="py-2 text-left font-extrabold">
                      {verdicts[w.word as Verdict]}
                    </th>
                    <td className="text-ink-2 text-right tabular-nums">{percent(w.film)}</td>
                    <td className="text-right tabular-nums">{percent(w.said)}</td>
                    <td className="text-right font-bold tabular-nums">{percent(w.was)}</td>
                    <td className="text-right tabular-nums">{number(w.habits)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        }
      >
        <p>{t.lock.how(r.gradedMatches, r.grades.length)}</p>
        <p className="text-base">{t.lock.agent}</p>
        <Terms />
      </Claim>

      <Claim title={t.evenings.title(shownBy(r.practice, evening.rounds, USUAL), USUAL, evening.similar.met)} chart={<Evenings practice={r.practice} />}>
        <p>{t.evenings.how(r.practice.matches, r.practice.uses, USUAL)}</p>
        <p>{t.evenings.can(r.practice.listeners)}</p>
        <p className="text-base">{t.evenings.learned}</p>
      </Claim>

      <Claim title={t.briefs.title(Math.round(miss), Math.round(sum('expected') / opponents.length))} chart={<Briefs scores={opponents} index={index} />}>
        <p>{t.briefs.all(opponents.length, sum('expected'), sum('actual'))}</p>
        <p className="text-base">{t.briefs.others(others.length, others.filter((s) => !s.film).length)}</p>
      </Claim>

      <Claim title={t.repeats.title(worse, r.families.length)} chart={<Repeats families={r.families} />}>
        <p>{t.repeats.chance(worse, r.families.length, places)}</p>
        <p>{t.repeats.evening}</p>
        <p className="text-base">{t.repeats.scale(family('agent').skill, family('agent').film)}</p>
      </Claim>

      <Claim title={t.fade.title} chart={<Fade families={r.families} />}>
        <p>{t.fade.why}</p>
      </Claim>

      <Claim title={t.honesty.title(r.filmSays.said, r.filmSays.was)} chart={<Honesty families={r.families} />}>
        <p>{t.honesty.why}</p>
      </Claim>

      <Claim title={t.purse.title(kind('FULL').was, kind('ECO').was)} chart={<Purse money={r.money} />}>
        <p>{t.purse.why}</p>
        <p>{t.purse.again(r.again.afterLoss, r.again.afterWin)}</p>
      </Claim>

      <Claim title={t.answers.title(r.asked)} chart={<Answers answers={r.answers} />}>
        <p>{t.answers.cypher(best, r.asked)}</p>
        <p>{t.answers.ownMap}</p>
        <p>{t.answers.lines(Math.min(...redrawn), Math.max(...redrawn))}</p>
        {thin && beaten && <p>{t.answers.hunches(thin, beaten)}</p>}
        <p>{t.answers.trial(r.liveTrial, r.trial)}</p>
      </Claim>

      <section className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="bg-ink text-cloud px-5 py-10 lg:px-10 lg:py-16">
          <h2 className="max-w-[34rem] text-[clamp(28px,3vw,46px)] leading-[1.04] font-extrabold text-balance font-stretch-[110%] ko:leading-[1.25] ko:tracking-tight">{t.honest.title}</h2>
        </div>
        <div className="px-5 py-10 lg:px-12 lg:py-16">
          <dl className="max-w-3xl space-y-5 text-[17px] leading-relaxed">
            {[t.honest.peeking, t.honest.tuning(r.matches - r.gradedMatches, r.gradedFrom, r.gradedMatches), t.honest.hand, t.honest.code, t.honest.data(r)].map(([name, rule]) => (
              <div key={name} className="grid gap-x-6 sm:grid-cols-[11rem_1fr]">
                <dt className="font-extrabold">{name}</dt>
                <dd>{rule}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 flex flex-wrap gap-3">
            <a className="bg-ink text-cloud rounded-full px-5 py-2.5 font-semibold" href="#/brief">
              {t.honest.open}
            </a>
            <a className="bg-sky-soft rounded-full px-5 py-2.5 font-semibold" href={REPO}>
              {t.honest.readCode}
            </a>
            <a className="bg-sky-soft rounded-full px-5 py-2.5 font-semibold" href={`${REPO}/blob/main/docs/METHODOLOGY.md`}>
              {t.honest.readMethod}
            </a>
          </p>
          <p className="text-ink-2 mt-10 max-w-3xl text-sm">
            {t.honest.credits} {page.country} {t.honest.licenses}{' '}
            <a href="./licenses/libraries.txt" className="underline">
              {t.honest.libraries}
            </a>
            ,{' '}
            <a href="./licenses/kotlin.txt" className="underline">
              Kotlin
            </a>
            ,{' '}
            <a href="./licenses/archivo.txt" className="underline">
              {t.honest.typeface}
            </a>
            .
          </p>
        </div>
      </section>
    </main>
  )
}

function Claim({ title, children, chart, first = false }: { title: string; children: ReactNode; chart: ReactNode; first?: boolean }) {
  const t = useLanguage().proof
  const Heading = first ? 'h1' : 'h2'
  return (
    <section className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className={`bg-sky px-5 lg:px-10 ${first ? 'pt-3 pb-10 lg:pt-5 lg:pb-16' : 'border-ink/15 border-t py-10 lg:py-16'}`}>
        {first && (
          <div className="mb-10 flex items-center justify-between gap-4 lg:mb-20">
            <Wordmark />
            <nav className="flex flex-wrap justify-end gap-x-4 text-[15px] font-semibold">
              <a href="#/brief" className="hover:underline">
                {t.back}
              </a>
              <LanguageSwitch />
            </nav>
          </div>
        )}
        <div className="max-w-[34rem] lg:sticky lg:top-12">
          <Heading className={`leading-[1.04] font-extrabold text-balance font-stretch-[110%] ko:leading-[1.25] ko:tracking-tight ${first ? 'text-[clamp(34px,4.2vw,64px)]' : 'text-[clamp(28px,3vw,46px)]'}`}>{title}</Heading>
          <div className="mt-5 space-y-3 text-[17px] leading-relaxed">{children}</div>
        </div>
      </div>
      <div className={`px-5 py-10 lg:px-12 lg:py-16 ${first ? '' : 'border-line border-t'}`}>{chart}</div>
    </section>
  )
}

import type { ReactNode } from 'react'
import { useData } from '../data/load'
import type { Index, LeagueRecord } from '../data/types'
import { longDate, percent } from '../data/words'
import { Wordmark } from '../ui/Wordmark'
import { Answers } from './Answers'
import { Briefs } from './Briefs'
import { Fade } from './Fade'
import { Honesty } from './Honesty'
import { Matches } from './Matches'
import { Repeats } from './Repeats'

const REPO = 'https://github.com/gyulbbe/202612_cloud9'
const VERBS = { LOCK: 'Lock', LIKELY: 'Likely', LEAN: 'Lean' } as Record<string, string>

export function ProofPage({ index }: { index: Index }) {
  const r = useData<LeagueRecord>('record.json')
  const lock = r.words[0]!
  const worse = r.families.filter((f) => f.film < 0).length
  const family = (id: string) => r.families.find((f) => f.id === id)!
  const best = r.answers.find((a) => a.proven)!
  const opponents = index.scores.filter((s) => !index.home.includes(s.team))
  const sum = (key: 'expected' | 'actual') => Math.round(opponents.reduce((n, s) => n + s[key], 0))
  const n = (v: number) => v.toLocaleString('en')
  const pts = (v: number) => Math.abs(v * 100).toFixed(0)

  return (
    <main className="min-h-full">
      <Claim
        first
        title={`When we call it a lock, it happens ${percent(lock.was)} of the time`}
        chart={
          <>
            <Matches grades={r.grades} home={index.home} names={index.names} />
            <table className="mt-8 w-full max-w-xl">
              <thead>
                <tr className="text-ink-2 text-left text-[13px]">
                  <th className="py-1.5 font-medium">Our word</th>
                  <th className="py-1.5 text-right font-medium">We said</th>
                  <th className="py-1.5 text-right font-medium">It happened</th>
                  <th className="py-1.5 text-right font-medium">Habits graded</th>
                </tr>
              </thead>
              <tbody>
                {r.words.map((w) => (
                  <tr key={w.verdict} className="border-line border-t text-lg">
                    <th scope="row" className="py-2 text-left font-extrabold">
                      {VERBS[w.verdict]}
                    </th>
                    <td className="text-right tabular-nums">{percent(w.said)}</td>
                    <td className="text-right font-bold tabular-nums">{percent(w.was)}</td>
                    <td className="text-right tabular-nums">{n(w.habits)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        }
      >
        <p>
          We replayed the calendar. Before each of {r.grades.length} professional matches the tool wrote down what both teams would do again, knowing only the matches before
          it. Then we counted. Every dot is one match.
        </p>
      </Claim>

      <Claim title={`Cloud9's opponents: we said ${sum('expected')} times. They did it ${sum('actual')} times.`} chart={<Briefs scores={opponents} index={index} />}>
        <p>
          All {opponents.length} briefs on opponents of Cloud9 and Cloud9 GC that said something we could check, the good days and the bad. Open one and play the match against it,
          round by round.
        </p>
      </Claim>

      <Claim title={`For ${worse} of ${r.families.length} things teams scout, film percentages did worse than the league average`} chart={<Repeats families={r.families} />}>
        <p>
          Something seen in 8 of 12 rounds is part habit and part chance, and only the habit comes back. Counting cannot tell them apart. On {worse} questions you would
          have prepared better by assuming the opponent is an average team.
        </p>
        <p>
          The top of this list deserves your evening. The bottom does not: which site they attack, how fast, who dies first and where the Operator holds change from match to
          match.
        </p>
        <p className="text-base">
          The scale is the share of the league average's error (Brier score) that goes away once you use what you know about the team. Too long for the chart: which agent a
          player picks, {percent(family('agent').skill)} for the forecast and {percent(family('agent').film)} for film.
        </p>
      </Claim>

      <Claim title="What you scouted about a defender is gone by 0:30" chart={<Fade families={r.families} />}>
        <p>
          Teams leave the barriers the way they always do, and then they play the round. Scouting pays for the opening seconds. That is where this tool looks.
        </p>
      </Claim>

      <Claim title={`Film says ${percent(r.filmSays.said)}. Expect ${percent(r.filmSays.was)}.`} chart={<Honesty families={r.families} />}>
        <p>
          We pull every percentage towards the league average, hard when there is little film and softly when there is a lot. How hard is learned from earlier matches. What is
          left can be taken at its word.
        </p>
      </Claim>

      <Claim title={`We tested ${r.asked} ideas about running into a setup. Only Cypher's matters.`} chart={<Answers answers={r.answers} />}>
        <p>
          Attacks that reach a site before 0:35 won {percent(best.into)} of {n(best.intoRounds)} rounds with Cypher set up on it and {percent(best.away)} of {n(best.awayRounds)} with
          his setup elsewhere. Compared on the same site of the same map, that is {pts(best.gain)} points. With {r.asked} tests something always looks good, so an answer had to
          survive a correction for that and hold in both halves of the calendar.
        </p>
        <p>
          It also works before anyone has seen the setup. Where the forecast for the coming round gave it even odds or better, early attacks won {pts(r.trial.gain)} points less
          often ({pts(r.trial.high)} to {pts(r.trial.low)}, {n(r.trial.rounds)} rounds).
        </p>
      </Claim>

      <section className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="bg-ink text-cloud px-5 py-10 lg:px-10 lg:py-16">
          <h2 className="max-w-[34rem] text-[clamp(28px,3vw,46px)] leading-[1.04] font-extrabold text-balance font-stretch-[110%]">How we kept ourselves honest</h2>
        </div>
        <div className="px-5 py-10 lg:px-12 lg:py-16">
          <dl className="max-w-3xl space-y-5 text-[17px] leading-relaxed">
            <Rule name="No peeking">
              The code replays the calendar. A forecast is handed out before the match it is about becomes evidence, and there is no other way to get one.
            </Rule>
            <Rule name="No tuning on the test">
              The {r.matches - r.gradedMatches} matches before {longDate(r.gradedFrom)} are for learning only. From then on everything that is learned, down to where the spots on a map are,
              is rebuilt at six points along the calendar from the matches played so far. Only the {r.gradedMatches} matches that came after count.
            </Rule>
            <Rule name="Same code on stage">The forecast you update by tapping squares is the Kotlin engine that was graded here, compiled to JavaScript.</Rule>
            <Rule name="Data">
              {n(r.matches)} matches, {n(r.games)} maps, {n(r.rounds)} rounds and {n(r.casts)} abilities of {r.teams} teams, {longDate(r.from)} to {longDate(r.to)}. This site shows the
              matches of Cloud9, Cloud9 GC and their opponents.
            </Rule>
          </dl>
          <p className="mt-8 flex flex-wrap gap-3">
            <a className="bg-ink text-cloud rounded-full px-5 py-2.5 font-semibold" href="#/">
              Open a brief
            </a>
            <a className="bg-sky-soft rounded-full px-5 py-2.5 font-semibold" href={REPO}>
              Read the code
            </a>
            <a className="bg-sky-soft rounded-full px-5 py-2.5 font-semibold" href={`${REPO}/blob/main/docs/METHODOLOGY.md`}>
              Read the method
            </a>
          </p>
          <p className="text-ink-2 mt-10 max-w-3xl text-sm">
            Match data by GRID. © GRID eSports GmbH and Riot Games. A fan-made project for the Cloud9 x JetBrains hackathon, not endorsed by Riot Games, Cloud9, JetBrains or
            GRID. Floor plans are drawn from where players walked, not from game files. Licenses:{' '}
            <a href="./licenses/libraries.txt" className="underline">
              libraries
            </a>
            ,{' '}
            <a href="./licenses/kotlin.txt" className="underline">
              Kotlin
            </a>
            ,{' '}
            <a href="./licenses/archivo.txt" className="underline">
              typeface
            </a>
            .
          </p>
        </div>
      </section>
    </main>
  )
}

function Claim({ title, children, chart, first = false }: { title: string; children: ReactNode; chart: ReactNode; first?: boolean }) {
  const Heading = first ? 'h1' : 'h2'
  return (
    <section className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className={`bg-sky px-5 lg:px-10 ${first ? 'pt-3 pb-10 lg:pt-5 lg:pb-16' : 'border-ink/15 border-t py-10 lg:py-16'}`}>
        {first && (
          <div className="mb-10 flex items-center justify-between gap-4 lg:mb-20">
            <Wordmark />
            <a href="#/" className="text-[15px] font-semibold hover:underline">
              Back to the brief
            </a>
          </div>
        )}
        <div className="max-w-[34rem] lg:sticky lg:top-12">
          <Heading className={`leading-[1.04] font-extrabold text-balance font-stretch-[110%] ${first ? 'text-[clamp(34px,4.2vw,64px)]' : 'text-[clamp(28px,3vw,46px)]'}`}>{title}</Heading>
          <div className="mt-5 space-y-3 text-[17px] leading-relaxed">{children}</div>
        </div>
      </div>
      <div className={`px-5 py-10 lg:px-12 lg:py-16 ${first ? '' : 'border-line border-t'}`}>{chart}</div>
    </section>
  )
}

function Rule({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-6 sm:grid-cols-[11rem_1fr]">
      <dt className="font-extrabold">{name}</dt>
      <dd>{children}</dd>
    </div>
  )
}

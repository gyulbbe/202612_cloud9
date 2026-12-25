import type { ReactNode } from 'react'
import { useData } from '../data/load'
import type { AnswerRecord, Index, LeagueRecord } from '../data/types'
import { longDate, percent, points } from '../data/words'
import { Wordmark } from '../ui/Wordmark'
import { Answers } from './Answers'
import { Briefs } from './Briefs'
import { Fade } from './Fade'
import { Honesty } from './Honesty'
import { Matches } from './Matches'
import { Purse } from './Purse'
import { Repeats } from './Repeats'

const REPO = 'https://github.com/gyulbbe/202612_cloud9'
const VERBS = { LOCK: 'Lock', LIKELY: 'Likely', LEAN: 'Lean' } as Record<string, string>

export function ProofPage({ index }: { index: Index }) {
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
  const sum = (key: 'expected' | 'actual') => Math.round(opponents.reduce((n, s) => n + s[key], 0))
  const miss = opponents.reduce((n, s) => n + Math.abs(s.expected - s.actual), 0) / opponents.length
  const kind = (money: string) => r.money.find((m) => m.money === money)!
  const redrawn = [...r.lines, ...r.buys].map((l) => Math.abs(l.gain))
  const n = (v: number) => v.toLocaleString('en')
  const pts = (v: number) => Math.abs(v * 100).toFixed(0)
  const range = (a: AnswerRecord) => `${points(a.gain)} points (${points(a.low)} to ${points(a.high)})`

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
                  <th className="py-1.5 text-right font-medium">Film said</th>
                  <th className="py-1.5 text-right font-medium">We said</th>
                  <th className="py-1.5 text-right font-medium">It happened</th>
                  <th className="py-1.5 text-right font-medium">Habits graded</th>
                </tr>
              </thead>
              <tbody>
                {r.words.map((w) => (
                  <tr key={w.word} className="border-line border-t text-lg">
                    <th scope="row" className="py-2 text-left font-extrabold">
                      {VERBS[w.word]}
                    </th>
                    <td className="text-ink-2 text-right tabular-nums">{percent(w.film)}</td>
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
          We replayed the calendar. Before each of {r.gradedMatches} professional matches the tool wrote down what sets both teams apart and will come back. It knew the matches
          before it, who plays and on which maps. Then we counted. Every dot is one of the {r.grades.length} matches in which a habit got its chance.
        </p>
        <p className="text-base">
          A habit needs its agent. The brief prints the chance that they pick it, and the habit is graded in the rounds in which they did.
        </p>
      </Claim>

      <Claim title={`Briefs on Cloud9’s opponents: off by ${miss.toFixed(0)} in ${(sum('expected') / opponents.length).toFixed(0)}, on average`} chart={<Briefs scores={opponents} index={index} />}>
        <p>
          All {opponents.length} briefs on opponents of Cloud9 and Cloud9 GC with a habit that got its chance, the good days and the bad. Too many here and too few there cancel out: over
          all of them we said {sum('expected')} times and they did it {sum('actual')} times. Open one and play the match against it, round by round.
        </p>
        <p className="text-base">
          The other {briefs.length - opponents.length} briefs had no numbered habit, or only on agents that stayed home. Most of what a team does is what every team does, and then the
          brief says so.
        </p>
      </Claim>

      <Claim title={`On ${worse} of ${r.families.length} questions about a team, film percentages did worse than the league average`} chart={<Repeats families={r.families} />}>
        <p>
          Something seen in 8 of 12 rounds is part habit and part chance, and only the habit comes back. Counting cannot tell them apart. On {worse} questions you would
          have prepared better by assuming the opponent is an average team, by more than luck explains. We asked all {r.families.length} about every team; {places} of them ask
          where somebody stands at one moment of the round.
        </p>
        <p>
          The top of this list deserves your evening. The bottom does not: which site they attack, how fast, who dies first and where the Operator holds change from match to
          match.
        </p>
        <p className="text-base">
          The scale is the share of the league average’s error (Brier score) that goes away once you use what you know about the team. Too long for the chart: which agent a
          player picks, {percent(family('agent').skill)} for the forecast and {percent(family('agent').film)} for film.
        </p>
      </Claim>

      <Claim title="What you scouted about a defender is gone after 30 seconds" chart={<Fade families={r.families} />}>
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

      <Claim title={`The same habits: ${percent(kind('FULL').was)} of full buys, ${percent(kind('ECO').was)} of ecos`} chart={<Purse money={r.money} />}>
        <p>
          Utility costs credits, so what they can afford moves the odds. Choose the kind of round above the habits and the brief follows. During a match, a trip that is missing on an
          eco hardly counts against the habit.
        </p>
        <p>
          Losing does not make them stop. From one full buy to the next, a habit came back {percent(r.again.afterLoss)} of the time after a lost round and{' '}
          {percent(r.again.afterWin)} after a won one.
        </p>
      </Claim>

      <Claim title={`We tested ${r.asked} ideas about running into a setup. Only Cypher’s could be proven.`} chart={<Answers answers={r.answers} />}>
        <p>
          Attacks that reach a site in the first 35 seconds won {percent(best.into)} of {n(best.intoRounds)} rounds with Cypher set up on it and {percent(best.away)} of {n(best.awayRounds)} with
          his setup elsewhere. Compared on the same site of the same map, that is {pts(best.gain)} points (95% range {pts(best.high)} to {pts(best.low)}). With {r.asked} tests
          something always looks good, so an answer had to survive a correction for that and hold in both halves of the calendar.
        </p>
        <p>
          A brief uses the figure for its map, from the matches before it. So it can differ from this one.
        </p>
        <p>
          We drew two lines by hand: 35 seconds for early and 18,000 credits for a full buy. Drawn elsewhere, the cost stays between {pts(Math.min(...redrawn))} and{' '}
          {pts(Math.max(...redrawn))} points.
        </p>
        {thin && beaten && (
          <p>
            Two hunches did not pass either. Hit the site they should guard less than others do: {range(thin)}. Hit the site that fell most often to the same utility before:{' '}
            {range(beaten)}, too close to luck after so many questions. So a brief shows you the rounds they lost with a setup. It does not tell you where to go.
          </p>
        )}
        <p>
          Would the brief have helped? Where it gave the setup even odds or better and was kept up to date during the match, early attacks won {pts(r.liveTrial.gain)} points less often
          ({pts(r.liveTrial.high)} to {pts(r.liveTrial.low)}, {n(r.liveTrial.rounds)} rounds). As printed the evening before, the figure is {pts(r.trial.gain)}, but {n(r.trial.rounds)} rounds
          are too few to prove it.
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
            <Rule name="Set by hand">
              When an attack counts as early, what a full buy is, and how close two trips must stand to be the same spot. We chose these with the data in view. The method page
              shows how little changes when they move.
            </Rule>
            <Rule name="Same code on stage">The forecast that follows a match round by round is the Kotlin engine that was graded here, compiled to JavaScript.</Rule>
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

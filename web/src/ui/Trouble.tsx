import { Component, type ContextType, type ReactNode } from 'react'
import { CutOff, NotLoaded } from '../data/load'
import { Spoken, useLanguage } from '../language/Languages'

/** Says what went wrong and what to do, instead of leaving an empty page. */
export class Trouble extends Component<{ children: ReactNode }, { error?: Error }> {
  static override contextType = Spoken
  declare context: ContextType<typeof Spoken>
  override state: { error?: Error } = {}

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  override render() {
    const { error } = this.state
    if (!error) return this.props.children
    const t = this.context.t.page
    return (
      <main className="bg-sky grid h-full place-items-center p-6">
        <div className="max-w-md">
          <h1 className="text-3xl font-extrabold font-stretch-expanded">{t.failed}</h1>
          <p className="mt-3">{error instanceof NotLoaded ? t.missing(error.file, error.status) : error instanceof CutOff ? t.cutOff : error.message}</p>
          <a className="bg-ink text-cloud mt-5 inline-block rounded-full px-5 py-2.5 font-semibold" href="./" onClick={() => location.reload()}>
            {t.back}
          </a>
        </div>
      </main>
    )
  }
}

/** Until we know the language, there is nothing to say. */
export function Loading({ wordless = false }: { wordless?: boolean }) {
  const { loading } = useLanguage().page
  return (
    <main className="bg-sky grid h-full place-items-center" aria-busy="true">
      {!wordless && <p className="text-xl font-semibold">{loading}</p>}
    </main>
  )
}

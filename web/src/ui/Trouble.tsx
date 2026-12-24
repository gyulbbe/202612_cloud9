import { Component, type ReactNode } from 'react'

/** Says what went wrong and what to do, instead of leaving an empty page. */
export class Trouble extends Component<{ children: ReactNode }, { error?: Error }> {
  override state: { error?: Error } = {}

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  override render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <main className="bg-sky grid h-full place-items-center p-6">
        <div className="max-w-md">
          <h1 className="text-3xl font-extrabold font-stretch-expanded">This page did not load</h1>
          <p className="mt-3">{error.message}</p>
          <a className="bg-ink text-cloud mt-5 inline-block rounded-full px-5 py-2.5 font-semibold" href="./" onClick={() => location.reload()}>
            Back to the first brief
          </a>
        </div>
      </main>
    )
  }
}

export function Loading() {
  return (
    <main className="bg-sky grid h-full place-items-center" aria-busy="true">
      <p className="text-xl font-semibold">Reading the film…</p>
    </main>
  )
}

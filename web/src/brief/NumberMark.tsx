import type { LiveForecast } from '../engine'

/** The number of a habit, as on the map: filled when it is likelier than not. */
export function NumberMark({ number, forecast, look }: { number?: number; forecast: LiveForecast; look: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full font-extrabold ${forecast.probability >= 0.5 ? 'border-echo-deep bg-echo-deep text-cloud' : 'border-echo bg-cloud text-ink'} ${look}`}>
      {number}
    </span>
  )
}

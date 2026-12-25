import { NotLoaded } from '../data/load'
import type { Phrase } from '../rehearsal'

/** Samples a second. The recordings have no more to offer. */
export const RATE = 24_000

/** Notes that count down where nobody has recorded the words: three short ones and a long high one. */
const BEEPS: Record<string, { hertz: number; seconds: number }> = {
  'count/three': { hertz: 660, seconds: 0.11 },
  'count/two': { hertz: 660, seconds: 0.11 },
  'count/one': { hertz: 660, seconds: 0.11 },
  'count/now': { hertz: 990, seconds: 0.45 },
}
export const isCounted = (phrase: string) => phrase in BEEPS

const recordings = new Map<string, Promise<AudioBuffer>>()

/** A recorded phrase, loaded once and kept. */
function recording(name: string): Promise<AudioBuffer> {
  let hit = recordings.get(name)
  if (!hit) {
    const file = `voice/${name}.mp3`
    hit = fetch(import.meta.env.BASE_URL + file).then(async (r) => {
      if (!r.ok) throw new NotLoaded(file, r.status)
      return new OfflineAudioContext(1, 1, RATE).decodeAudioData(await r.arrayBuffer())
    })
    hit.catch(() => recordings.delete(name))
    recordings.set(name, hit)
  }
  return hit
}

/**
 * Puts phrases on one tape, each at its second. A browser plays a whole tape on time, even when it is too busy to start
 * single recordings on time, and it goes on when a phone turns its screen off.
 *
 * @param spoken whether the recorded voice speaks. If not, the tape only has the notes of the countdown.
 * @returns the address of a sound file
 */
export async function mix(phrases: Phrase[], spoken: boolean): Promise<string> {
  const seconds = Math.max(0, ...phrases.map((p) => p.from + p.seconds)) + 0.5
  const tape = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE)
  if (spoken) {
    const sounds = await Promise.all(phrases.map((p) => recording(p.name)))
    sounds.forEach((buffer, i) => {
      const source = new AudioBufferSourceNode(tape, { buffer })
      source.connect(tape.destination)
      source.start(phrases[i]!.from)
    })
  } else {
    for (const { name, from } of phrases) {
      const beep = BEEPS[name]
      if (!beep) continue
      const note = new OscillatorNode(tape, { frequency: beep.hertz })
      const volume = new GainNode(tape, { gain: 0 })
      volume.gain.setValueAtTime(0, from)
      volume.gain.linearRampToValueAtTime(0.35, from + 0.01)
      volume.gain.setValueAtTime(0.35, from + beep.seconds - 0.03)
      volume.gain.linearRampToValueAtTime(0, from + beep.seconds)
      note.connect(volume).connect(tape.destination)
      note.start(from)
      note.stop(from + beep.seconds)
    }
  }
  return URL.createObjectURL(new Blob([wav((await tape.startRendering()).getChannelData(0))], { type: 'audio/wav' }))
}

/** The simplest sound file there is: a header of 44 bytes, then every sample as a whole number. */
export function wav(samples: Float32Array): ArrayBuffer {
  const bytes = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(bytes)
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, RATE, true)
  view.setUint32(28, RATE * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.round(Math.min(Math.max(s, -1), 1) * 32767), true))
  return bytes
}

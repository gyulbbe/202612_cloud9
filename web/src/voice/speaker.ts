import type { Phrase } from '../rehearsal'
import { isCounted, mix } from './mixer'

/** The language on screen, as far as the voice needs it. */
export interface Tongue {
  code: string
  /** What a phrase says. */
  words: (phrase: string) => string
}

interface Track {
  phrases: Phrase[]
  tongue: Tongue
  /** Who reads what is not in English. Without such a voice, everybody hears the English recordings. */
  reader?: SpeechSynthesisVoice
  file: Promise<string>
  /** The same, once it is there. */
  ready?: string
}

/** The recordings are in English. For another language the device has to have a voice of its own. */
const RECORDED = 'en'
function readerFor(code: string): SpeechSynthesisVoice | undefined {
  if (code === RECORDED || !('speechSynthesis' in window)) return undefined
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(code))
  return voices.find((v) => v.localService) ?? voices[0]
}

/** So far apart may the sound and the picture be before one of them has to jump. In seconds. */
const NOTICEABLE = 0.25

/**
 * The voice in one ear. It plays one track at a time, and its position in that track is the clock for everything on screen.
 *
 * Phones only let a page make sound after somebody has touched it, and then only through the element that played first.
 * So there is one such element, and every track goes through it.
 */
export class Speaker {
  private readonly audio = new Audio()
  private readonly tracks = new Map<string, Track>()
  private playing?: Track
  private read = 0
  /** When the track would have started if nothing had ever held it up. */
  private started = 0
  private held?: number
  /** There is no sound to go by: no permission, no file, or the end of the track. */
  private silent = true

  constructor() {
    this.audio.preload = 'auto'
    this.audio.addEventListener('ended', () => (this.silent = true))
    // Chrome only starts to look for the voices of the device when somebody asks.
    if ('speechSynthesis' in window) speechSynthesis.getVoices()
  }

  get muted() {
    return this.audio.muted
  }
  set muted(muted: boolean) {
    this.audio.muted = muted
    if (muted) this.hush()
  }

  /** Mixes a track, so that it can start at once later. */
  prepare(name: string, phrases: Phrase[], tongue: Tongue): Track {
    const key = `${tongue.code}/${name}`
    let track = this.tracks.get(key)
    if (!track) {
      const reader = readerFor(tongue.code)
      const file = mix(phrases, !reader)
      const mixed: Track = { phrases, tongue, reader, file }
      file.then(
        (address) => (mixed.ready = address),
        () => this.tracks.delete(key),
      )
      this.tracks.set(key, (track = mixed))
    }
    return track
  }

  /** Starts a track, at its beginning or at some second of it. When there can be no sound, only the clock runs. */
  async play(name: string, phrases: Phrase[], tongue: Tongue, from = 0) {
    this.stop()
    const track = this.prepare(name, phrases, tongue)
    this.playing = track
    this.read = phrases.filter((p) => p.from < from).length
    this.started = performance.now() - from * 1000
    this.silent = true
    try {
      // The words wait for nobody: a slow line must not keep the round from starting. And a phone only plays what
      // somebody has just touched, so it does not even wait for a file that is there.
      const file = track.ready ?? (await Promise.race([track.file, new Promise<never>((_, no) => setTimeout(no, 1200))]))
      if (this.playing !== track) return
      this.audio.src = file
      this.audio.currentTime = from
      await this.audio.play()
      if (this.playing !== track) return
      // Phones take a moment before they make a sound, and the clock of the game does not wait for them. As long as
      // nobody would miss a word, that moment is skipped.
      const late = performance.now() - this.started - this.audio.currentTime * 1000
      if (performance.now() - this.started < (phrases[this.read]?.from ?? 0) * 1000) this.audio.currentTime += late / 1000
      else this.started += late
      this.silent = false
    } catch {
      // The words are on the screen as well.
    }
  }

  /** Seconds into the track. To be asked for every picture, because that is also when the device reads what is due. */
  tick(): number {
    if (!this.playing) return 0
    if (this.held !== undefined) return (this.held - this.started) / 1000
    // The sound tells the time in little jumps. A stopwatch runs evenly, and only has to be put right now and then.
    if (!this.silent) {
      const off = this.audio.currentTime * 1000 - (performance.now() - this.started)
      this.started -= Math.abs(off) > NOTICEABLE * 1000 ? off : off * 0.05
    }
    const second = (performance.now() - this.started) / 1000
    const { phrases, reader } = this.playing
    while (this.read < phrases.length && phrases[this.read]!.from <= second) this.say(phrases[this.read++]!, second, reader)
    return second
  }

  /** Nobody can play while the page is out of sight. */
  hold(yes: boolean) {
    if (yes === (this.held !== undefined) || !this.playing) return
    if (yes) {
      this.held = performance.now()
      this.audio.pause()
      this.hush()
    } else {
      this.started += performance.now() - this.held!
      this.held = undefined
      if (!this.silent) this.audio.play().catch(() => (this.silent = true))
    }
  }

  stop() {
    this.playing = undefined
    this.held = undefined
    this.audio.pause()
    this.hush()
  }

  private say(phrase: Phrase, second: number, reader?: SpeechSynthesisVoice) {
    if (!reader || this.muted || isCounted(phrase.name) || second - phrase.from > 1) return
    const words = new SpeechSynthesisUtterance(this.playing!.tongue.words(phrase.name))
    words.voice = reader
    words.lang = reader.lang
    words.rate = 1.15
    speechSynthesis.speak(words)
  }

  private hush() {
    if ('speechSynthesis' in window) speechSynthesis.cancel()
  }
}

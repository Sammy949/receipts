/**
 * The slideshow's soundtrack: "New Shoes" by Holizna, from the Happy Lo-Fi collection,
 * released CC0 (public domain) on OpenGameArt. No attribution is required and nothing
 * stops someone posting a screen recording of their cards with it; the credit in the
 * studio is a courtesy.
 *
 * The file only loads after the first tap, click or key press (browsers keep audio
 * locked until one anyway), so a visitor who never interacts never downloads it. It
 * plays through Web Audio so fades work on iPhones too, where an audio element's volume
 * can't be changed.
 */

export const TRACK = {
  src: "/music/new-shoes.mp3",
  title: "New Shoes",
  artist: "Holizna",
  licence: "CC0",
  source: "https://opengameart.org/content/happy-lo-fi-lofi-collection",
}

export type Music = {
  /** Call from a tap, click or key press: browsers keep audio locked until one. */
  unlock(): void
  readonly locked: boolean
  setPlaying(on: boolean): void
  dispose(): void
}

export function createMusic(): Music {
  let ctx: AudioContext | null = null
  let audio: HTMLAudioElement | null = null
  let gain: GainNode | null = null
  let wanted = false
  let pauseTimer: ReturnType<typeof setTimeout> | null = null

  /** Built on the first gesture: the context, the element (which starts the download), the gain. */
  function ensure() {
    if (ctx) return
    ctx = new AudioContext()
    audio = new Audio(TRACK.src)
    audio.loop = true
    audio.preload = "auto"
    gain = ctx.createGain()
    gain.gain.value = 0
    ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination)
  }

  function apply() {
    if (!ctx || !audio || !gain) return
    const now = ctx.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    if (pauseTimer) clearTimeout(pauseTimer)
    if (wanted) {
      void ctx.resume()
      void audio.play().catch(() => {})
      // In over a second and a half.
      gain.gain.linearRampToValueAtTime(0.7, now + 1.5)
    } else {
      // Out over two, then pause so it isn't decoding in silence.
      gain.gain.linearRampToValueAtTime(0, now + 2)
      pauseTimer = setTimeout(() => audio?.pause(), 2100)
    }
  }

  return {
    unlock() {
      ensure()
      void ctx?.resume()
      apply()
    },
    get locked() {
      return !ctx || ctx.state !== "running"
    },
    setPlaying(on) {
      wanted = on
      apply()
    },
    dispose() {
      if (pauseTimer) clearTimeout(pauseTimer)
      audio?.pause()
      if (audio) audio.src = ""
      void ctx?.close()
    },
  }
}

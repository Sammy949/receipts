/**
 * A small generative lo-fi loop for the slideshow, made in the browser with Web Audio:
 * soft pad chords, a round bass, a quiet arpeggio and brushed drums, through a warm
 * filter and a generated room reverb. Nothing to download and no licence to clear, so
 * a screen recording of the cards can't be claimed or muted.
 *
 * Browsers only start audio after a tap or click, so create this from a user gesture.
 * setPlaying() fades the whole mix in or out; the loop keeps time underneath.
 */

const BPM = 74
const BEAT = 60 / BPM
const BAR = BEAT * 4

/** Fmaj7, Em7, Dm7, Cmaj7: a slow walk down that never quite resolves. MIDI notes. */
const CHORDS = [
  [53, 57, 60, 64],
  [52, 55, 59, 62],
  [50, 53, 57, 60],
  [48, 52, 55, 59],
]
/** Arpeggio steps through each chord, an octave up, eighth notes. -1 rests. */
const ARP = [0, 2, 3, 1, 2, -1, 3, 2]

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

export type Music = {
  setPlaying(on: boolean): void
  dispose(): void
}

export function createMusic(): Music {
  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = 0

  // Warmth: roll off the top, glue it with gentle compression.
  const tone = ctx.createBiquadFilter()
  tone.type = "lowpass"
  tone.frequency.value = 2400
  const glue = ctx.createDynamicsCompressor()
  glue.threshold.value = -18
  glue.ratio.value = 3
  tone.connect(glue).connect(master).connect(ctx.destination)

  // A room: two seconds of decaying noise as the impulse.
  const room = ctx.createConvolver()
  const length = ctx.sampleRate * 2
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = impulse.getChannelData(c)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3)
  }
  room.buffer = impulse
  const wet = ctx.createGain()
  wet.gain.value = 0.32
  room.connect(wet).connect(tone)

  const bus = (level: number, reverb = 0.5) => {
    const g = ctx.createGain()
    g.gain.value = level
    g.connect(tone)
    const send = ctx.createGain()
    send.gain.value = reverb
    g.connect(send).connect(room)
    return g
  }
  const padBus = bus(0.11, 0.8)
  const bassBus = bus(0.22, 0.15)
  const arpBus = bus(0.07, 0.9)
  const drumBus = bus(0.16, 0.25)

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const nd = noise.getChannelData(0)
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1

  function voice(type: OscillatorType, f: number, at: number, dur: number, attack: number, out: AudioNode, detune = 0) {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.value = f
    osc.detune.value = detune
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(1, at + attack)
    env.gain.setTargetAtTime(0, at + dur, dur * 0.35)
    osc.connect(env).connect(out)
    osc.start(at)
    osc.stop(at + dur * 2.5)
  }

  function kick(at: number) {
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(110, at)
    osc.frequency.exponentialRampToValueAtTime(42, at + 0.18)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.9, at)
    env.gain.exponentialRampToValueAtTime(0.001, at + 0.32)
    osc.connect(env).connect(drumBus)
    osc.start(at)
    osc.stop(at + 0.35)
  }

  function brush(at: number, level: number, long = false) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    const hp = ctx.createBiquadFilter()
    hp.type = "highpass"
    hp.frequency.value = long ? 1800 : 6000
    const env = ctx.createGain()
    env.gain.setValueAtTime(level, at)
    env.gain.exponentialRampToValueAtTime(0.001, at + (long ? 0.22 : 0.06))
    src.connect(hp).connect(env).connect(drumBus)
    src.start(at)
    src.stop(at + 0.3)
  }

  function scheduleBar(bar: number, at: number) {
    const chord = CHORDS[bar % CHORDS.length]
    // Pad: each note twice, slightly detuned, slow attack.
    for (const note of chord) {
      voice("triangle", freq(note), at, BAR * 0.92, 0.9, padBus, -6)
      voice("sine", freq(note), at, BAR * 0.92, 1.1, padBus, 5)
    }
    // Bass: the root, on 1 and the "and" of 3.
    voice("sine", freq(chord[0] - 12), at, BEAT * 1.6, 0.02, bassBus)
    voice("sine", freq(chord[0] - 12), at + BEAT * 2.5, BEAT * 1.2, 0.02, bassBus)
    // Arpeggio.
    ARP.forEach((step, i) => {
      if (step < 0) return
      voice("sine", freq(chord[step] + 12), at + i * (BEAT / 2), BEAT * 0.45, 0.01, arpBus)
    })
    // Drums: a lazy kick, brushed snare on 2 and 4, soft eighth hats with a swing.
    kick(at)
    kick(at + BEAT * 2.5)
    brush(at + BEAT, 0.5, true)
    brush(at + BEAT * 3, 0.5, true)
    for (let i = 0; i < 8; i++) brush(at + i * (BEAT / 2) + (i % 2 ? BEAT * 0.08 : 0), i % 2 ? 0.12 : 0.2)
  }

  // Look-ahead scheduler: keep the next bar booked a little before it's due.
  let bar = 0
  let next = ctx.currentTime + 0.1
  const timer = setInterval(() => {
    while (next < ctx.currentTime + BAR) {
      scheduleBar(bar++, next)
      next += BAR
    }
  }, 200)

  return {
    setPlaying(on) {
      if (on && ctx.state === "suspended") void ctx.resume()
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(master.gain.value, now)
      // In over a second and a half, out over two: a fade, never a cut.
      master.gain.linearRampToValueAtTime(on ? 0.55 : 0, now + (on ? 1.5 : 2))
    },
    dispose() {
      clearInterval(timer)
      void ctx.close()
    },
  }
}

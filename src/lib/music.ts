/**
 * A small generative groove for the slideshow, made in the browser with Web Audio, in
 * a warm neo-soul / lo-fi vein rather than anything club: a Rhodes-style electric piano
 * comping jazzy chords, a round finger bass, a vibraphone melody, and soft swung drums
 * (kick, rimshot, shaker), with a little tape wobble and vinyl hiss. Nothing to
 * download and no licence to clear, so a screen recording of the cards can't be
 * claimed or muted.
 *
 * Browsers keep audio locked until the first tap, click or key press: create this any
 * time, call unlock() from that first gesture. setPlaying() fades the mix in or out.
 */

const BPM = 90
const BEAT = 60 / BPM
const BAR = BEAT * 4
/** Swung eighths: the offbeat lands a little late, which is most of the feel. */
const SWING = BEAT * 0.58

/** Dm9, G13, Cmaj9, Am9: ii-V-I-vi with the colour notes in. MIDI notes. */
const CHORDS = [
  [50, 53, 57, 60, 64],
  [43, 53, 57, 59, 64],
  [48, 52, 55, 59, 62],
  [45, 52, 55, 60, 64],
]
const ROOTS = [38, 43, 36, 45]
/** Vibraphone phrases over two bars, as [beat offset, MIDI note, length in beats]. */
const PHRASES: [number, number, number][][] = [
  [
    [0.5, 74, 0.5],
    [1, 76, 1],
    [2.5, 72, 0.5],
    [3, 74, 1.5],
    [5.5, 69, 0.5],
    [6, 72, 1.5],
  ],
  [
    [0, 76, 0.5],
    [0.5, 79, 1],
    [2, 76, 0.5],
    [2.5, 74, 1.5],
    [5, 72, 0.5],
    [5.5, 69, 2],
  ],
]

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

export type Music = {
  /** Call from a tap, click or key press: browsers keep audio locked until one. */
  unlock(): void
  readonly locked: boolean
  setPlaying(on: boolean): void
  dispose(): void
}

export function createMusic(): Music {
  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = 0

  // Warm the top end off, then glue gently.
  const tone = ctx.createBiquadFilter()
  tone.type = "lowpass"
  tone.frequency.value = 4200
  tone.Q.value = 0.4
  const glue = ctx.createDynamicsCompressor()
  glue.threshold.value = -20
  glue.ratio.value = 2.5
  tone.connect(glue).connect(master).connect(ctx.destination)

  // A small room: a second and a half of decaying noise.
  const room = ctx.createConvolver()
  const length = Math.floor(ctx.sampleRate * 1.5)
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = impulse.getChannelData(c)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.6)
  }
  room.buffer = impulse
  const wet = ctx.createGain()
  wet.gain.value = 0.28
  room.connect(wet).connect(tone)

  const bus = (level: number, reverb: number) => {
    const g = ctx.createGain()
    g.gain.value = level
    g.connect(tone)
    const send = ctx.createGain()
    send.gain.value = reverb
    g.connect(send).connect(room)
    return g
  }
  const keysBus = bus(0.16, 0.45)
  const bassBus = bus(0.3, 0.05)
  const vibesBus = bus(0.1, 0.7)
  const drumBus = bus(0.24, 0.12)

  // Tape wobble: a slow, slight pitch drift on the keys and vibes.
  const wobble = ctx.createOscillator()
  wobble.frequency.value = 0.35
  const wobbleDepth = ctx.createGain()
  wobbleDepth.gain.value = 5 // cents
  wobble.connect(wobbleDepth)
  wobble.start()

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const nd = noise.getChannelData(0)
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1

  // Vinyl: a quiet bed of filtered hiss under everything.
  const hiss = ctx.createBufferSource()
  hiss.buffer = noise
  hiss.loop = true
  const hissTone = ctx.createBiquadFilter()
  hissTone.type = "bandpass"
  hissTone.frequency.value = 3000
  hissTone.Q.value = 0.6
  const hissLevel = ctx.createGain()
  hissLevel.gain.value = 0.012
  hiss.connect(hissTone).connect(hissLevel).connect(tone)
  hiss.start()

  /**
   * Electric piano by FM: a sine carrier, a sine modulator at the same pitch whose depth
   * starts high and falls fast. That falling brightness is the tine's bark.
   */
  function rhodes(note: number, at: number, dur: number, velocity: number) {
    const f = freq(note)
    const carrier = ctx.createOscillator()
    carrier.frequency.value = f
    wobbleDepth.connect(carrier.detune)
    const modulator = ctx.createOscillator()
    modulator.frequency.value = f
    const depth = ctx.createGain()
    depth.gain.setValueAtTime(f * 2.4 * velocity, at)
    depth.gain.exponentialRampToValueAtTime(f * 0.35, at + 0.25)
    modulator.connect(depth).connect(carrier.frequency)
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0, at)
    amp.gain.linearRampToValueAtTime(0.32 * velocity, at + 0.006)
    amp.gain.exponentialRampToValueAtTime(0.12 * velocity, at + 0.6)
    amp.gain.setTargetAtTime(0, at + dur, 0.18)
    carrier.connect(amp).connect(keysBus)
    carrier.start(at)
    modulator.start(at)
    carrier.stop(at + dur + 1.2)
    modulator.stop(at + dur + 1.2)
    // Let go of the shared wobble when the note ends, or every note stays wired to it.
    carrier.onended = () => wobbleDepth.disconnect(carrier.detune)
  }

  /** Vibraphone: a pure tone with a soft upper partial and a gentle tremolo. */
  function vibes(note: number, at: number, dur: number) {
    const f = freq(note)
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0, at)
    amp.gain.linearRampToValueAtTime(0.5, at + 0.004)
    amp.gain.exponentialRampToValueAtTime(0.001, at + dur + 1.1)
    const trem = ctx.createOscillator()
    trem.frequency.value = 5.5
    const tremDepth = ctx.createGain()
    tremDepth.gain.value = 0.12
    trem.connect(tremDepth).connect(amp.gain)
    for (const [ratio, level] of [
      [1, 1],
      [4, 0.18],
    ]) {
      const osc = ctx.createOscillator()
      osc.frequency.value = f * ratio
      wobbleDepth.connect(osc.detune)
      const g = ctx.createGain()
      g.gain.value = level
      osc.connect(g).connect(amp)
      osc.start(at)
      osc.stop(at + dur + 1.2)
      osc.onended = () => wobbleDepth.disconnect(osc.detune)
    }
    amp.connect(vibesBus)
    trem.start(at)
    trem.stop(at + dur + 1.2)
  }

  /** Finger bass: a round sine with a little body, plucked, darkened. */
  function bass(note: number, at: number, dur: number) {
    const f = freq(note)
    const lp = ctx.createBiquadFilter()
    lp.type = "lowpass"
    lp.frequency.value = 520
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0, at)
    amp.gain.linearRampToValueAtTime(0.8, at + 0.008)
    amp.gain.exponentialRampToValueAtTime(0.35, at + 0.25)
    amp.gain.setTargetAtTime(0, at + dur, 0.06)
    for (const [type, level] of [
      ["sine", 1],
      ["triangle", 0.35],
    ] as const) {
      const osc = ctx.createOscillator()
      osc.type = type
      osc.frequency.value = f
      const g = ctx.createGain()
      g.gain.value = level
      osc.connect(g).connect(lp)
      osc.start(at)
      osc.stop(at + dur + 0.5)
    }
    lp.connect(amp).connect(bassBus)
  }

  function kick(at: number, level = 0.9) {
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(95, at)
    osc.frequency.exponentialRampToValueAtTime(48, at + 0.14)
    const env = ctx.createGain()
    env.gain.setValueAtTime(level, at)
    env.gain.exponentialRampToValueAtTime(0.001, at + 0.38)
    osc.connect(env).connect(drumBus)
    osc.start(at)
    osc.stop(at + 0.4)
  }

  function noiseHit(at: number, level: number, type: BiquadFilterType, f: number, q: number, length: number) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = f
    filter.Q.value = q
    const env = ctx.createGain()
    env.gain.setValueAtTime(level, at)
    env.gain.exponentialRampToValueAtTime(0.001, at + length)
    src.connect(filter).connect(env).connect(drumBus)
    src.start(at, Math.random() * 0.5)
    src.stop(at + length + 0.05)
  }

  /** A rimshot: a short woody knock plus a snap of noise. */
  function rim(at: number) {
    const osc = ctx.createOscillator()
    osc.type = "triangle"
    osc.frequency.value = 480
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.35, at)
    env.gain.exponentialRampToValueAtTime(0.001, at + 0.05)
    osc.connect(env).connect(drumBus)
    osc.start(at)
    osc.stop(at + 0.06)
    noiseHit(at, 0.3, "bandpass", 2200, 1.2, 0.07)
  }

  function scheduleBar(bar: number, at: number) {
    const i = bar % CHORDS.length
    const chord = CHORDS[i]
    const off = (beat: number) => at + beat * BEAT + SWING - BEAT / 2

    // Keys: the chord on one, pushes on the offbeat of two and of three.
    for (const note of chord) rhodes(note, at, BEAT * 1.4, 0.9)
    for (const note of chord.slice(1)) rhodes(note, off(1), BEAT * 0.4, 0.6)
    for (const note of chord.slice(1)) rhodes(note, off(2), BEAT * 0.9, 0.7)

    // Bass: root on one, a walk up to the fifth, an approach into the next bar.
    const root = ROOTS[i]
    const nextRoot = ROOTS[(i + 1) % ROOTS.length]
    bass(root, at, BEAT * 1.2)
    bass(root + 7, off(1), BEAT * 0.5)
    bass(root + 12, at + BEAT * 2, BEAT * 0.8)
    bass(nextRoot + (nextRoot > root ? -1 : 1), off(3), BEAT * 0.45)

    // Vibes: a phrase across every two bars, a different one each time round.
    if (bar % 2 === 0) {
      const phrase = PHRASES[Math.floor(bar / 2) % PHRASES.length]
      for (const [beat, note, len] of phrase) {
        const swung = beat % 1 === 0.5 ? Math.floor(beat) * BEAT + SWING : beat * BEAT
        vibes(note, at + swung, len * BEAT)
      }
    }

    // Drums: kick on one and the "and" of two, rim on two and four, swung shaker.
    kick(at)
    kick(off(1), 0.6)
    if (bar % 4 === 3) kick(off(3), 0.5)
    rim(at + BEAT)
    rim(at + BEAT * 3)
    for (let beat = 0; beat < 4; beat++) {
      noiseHit(at + beat * BEAT, 0.09, "highpass", 7500, 0.7, 0.05)
      noiseHit(off(beat), 0.06, "highpass", 8500, 0.7, 0.04)
    }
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
    unlock() {
      if (ctx.state === "suspended") void ctx.resume()
    },
    get locked() {
      return ctx.state !== "running"
    },
    setPlaying(on) {
      if (on && ctx.state === "suspended") void ctx.resume()
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(master.gain.value, now)
      // In over a second and a half, out over two: a fade, never a cut.
      master.gain.linearRampToValueAtTime(on ? 0.6 : 0, now + (on ? 1.5 : 2))
    },
    dispose() {
      clearInterval(timer)
      void ctx.close()
    },
  }
}

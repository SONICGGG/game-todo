type Cue = 'add' | 'done' | 'undo' | 'bind' | 'delete' | 'open'

let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

interface Tone {
  freq: number
  duration: number
  type: OscillatorType
  delay: number
  gain: number
}

const RECIPES: Record<Cue, Tone[]> = {
  add: [
    { freq: 880, duration: 0.09, type: 'square', delay: 0, gain: 0.05 },
    { freq: 1320, duration: 0.1, type: 'square', delay: 0.07, gain: 0.04 }
  ],
  done: [
    { freq: 660, duration: 0.1, type: 'triangle', delay: 0, gain: 0.06 },
    { freq: 990, duration: 0.12, type: 'triangle', delay: 0.08, gain: 0.05 },
    { freq: 1320, duration: 0.16, type: 'triangle', delay: 0.17, gain: 0.04 }
  ],
  undo: [{ freq: 420, duration: 0.14, type: 'sine', delay: 0, gain: 0.05 }],
  bind: [
    { freq: 520, duration: 0.08, type: 'sawtooth', delay: 0, gain: 0.035 },
    { freq: 780, duration: 0.12, type: 'sawtooth', delay: 0.06, gain: 0.03 }
  ],
  delete: [{ freq: 220, duration: 0.18, type: 'sawtooth', delay: 0, gain: 0.04 }],
  open: [{ freq: 1040, duration: 0.07, type: 'sine', delay: 0, gain: 0.035 }]
}

export function playCue(cue: Cue): void {
  const audio = getCtx()
  if (!audio) return
  const now = audio.currentTime

  for (const tone of RECIPES[cue]) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    const start = now + tone.delay
    const end = start + tone.duration

    osc.type = tone.type
    osc.frequency.setValueAtTime(tone.freq, start)
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, tone.freq * 0.92), end)

    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(tone.gain, start + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)

    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start(start)
    osc.stop(end + 0.02)
  }
}

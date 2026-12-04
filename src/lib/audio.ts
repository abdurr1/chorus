import { BANDS } from './presets'
import type { Device, SourceId, State, VoiceState } from './types'

/* ------------------------------------------------------------------ */
/*  Real Web Audio multi-output engine                                  */
/* ------------------------------------------------------------------ */

const PITCH_WORKLET = `
class PitchShift extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'pitch', defaultValue: 0, minValue: -24, maxValue: 24, automationRate: 'k-rate' },
      { name: 'mix', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'robot', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' }
    ]
  }
  constructor() {
    super()
    this.size = 1 << 16
    this.mask = this.size - 1
    this.buf = new Float32Array(this.size)
    this.w = 0
    this.grain = Math.floor(sampleRate * 0.085)
    this.hop = this.grain >> 1
    this.delay = this.grain + Math.floor(sampleRate * 0.01)
    this.grains = [
      { start: -this.grain, t: 0 },
      { start: 0, t: 0 }
    ]
    this.sinceStart = 0
    this.phase = 0
  }
  read(pos) {
    const i = Math.floor(pos)
    const f = pos - i
    const a = this.buf[i & this.mask]
    const b = this.buf[(i + 1) & this.mask]
    return a + (b - a) * f
  }
  process(inputs, outputs, params) {
    const input = inputs[0][0]
    const out = outputs[0][0]
    if (!out) return true
    const pitch = params.pitch[0]
    const mix = params.mix[0]
    const robot = params.robot[0]
    const ratio = Math.pow(2, pitch / 12)
    const inc = 1 / sampleRate
    for (let i = 0; i < out.length; i++) {
      const dry = input ? input[i] : 0
      this.buf[this.w & this.mask] = dry
      this.w++
      this.sinceStart++
      if (this.sinceStart >= this.hop) {
        this.sinceStart = 0
        const oldest = this.grains.reduce((a, b) => (a.start < b.start ? a : b))
        oldest.start = this.w - this.delay
        oldest.t = 0
      }
      let wet = 0
      let weight = 0
      for (let g = 0; g < this.grains.length; g++) {
        const grain = this.grains[g]
        if (grain.t < this.grain) {
          const pos = grain.start + grain.t * ratio
          const win = 0.5 - 0.5 * Math.cos((2 * Math.PI * grain.t) / this.grain)
          wet += this.read(pos) * win
          weight += win
          grain.t++
        }
      }
      wet = weight > 0.0001 ? wet / Math.max(1, weight) : 0
      // ring modulation for the robotic colours
      this.phase += inc * (42 + robot * 40)
      const ring = Math.sin(this.phase * 2 * Math.PI)
      wet = wet * (1 - robot) + wet * ring * robot * 2.2
      out[i] = dry * (1 - mix) + wet * mix
    }
    return true
  }
}
registerProcessor('pitch-shift', PitchShift)
`

type Channel = {
  ctx: AudioContext
  input: GainNode
  src: Record<SourceId, GainNode>
  eq: BiquadFilterNode[]
  delay: DelayNode
  pan: StereoPannerNode
  vol: GainNode
  analyser: AnalyserNode
  sink: GainNode
  real: boolean
  connected: boolean
  voice: {
    in: GainNode
    out: GainNode
    dry: GainNode
    wet: GainNode
    node: AudioWorkletNode | null
    drive: WaveShaperNode
    tone: BiquadFilterNode
    formant: BiquadFilterNode
  }
  demo: AudioBufferSourceNode | null
  file: AudioBufferSourceNode | null
}

type Buffers = { demo: AudioBuffer | null; file: AudioBuffer | null }

const cache = new Map<number, [Float32Array, Float32Array]>()

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

/** Generates a warm, loopable two-bar lo-fi phrase used as the demo source. */
function buildDemo(sr: number): [Float32Array, Float32Array] {
  const hit = cache.get(sr)
  if (hit) return hit
  const bpm = 90
  const beat = 60 / bpm
  const bars = 2
  const len = Math.ceil(beat * 4 * bars * sr)
  const L = new Float32Array(len)
  const R = new Float32Array(len)
  const chords = [
    [57, 60, 64, 67],
    [53, 57, 60, 64],
    [48, 55, 64, 67],
    [55, 59, 62, 67],
  ]
  const rand = (seed: number) => {
    let s = seed
    return () => {
      s = (s * 1103515245 + 12345) & 0x7fffffff
      return s / 0x7fffffff
    }
  }
  const noise = rand(7)

  for (let bar = 0; bar < bars; bar++) {
    const chord = chords[bar % chords.length]
    const barStart = Math.floor(bar * beat * 4 * sr)

    // pad
    chord.forEach((note, idx) => {
      const f = midi(note)
      const start = barStart
      const dur = Math.floor(beat * 4 * sr)
      for (let i = 0; i < dur; i++) {
        const t = i / sr
        const env = Math.min(1, t / 0.18) * Math.min(1, (dur / sr - t) / 0.3)
        const s =
          Math.sin(2 * Math.PI * f * t) * 0.5 +
          Math.sin(2 * Math.PI * f * 2 * t) * 0.16 +
          Math.sin(2 * Math.PI * f * 3 * t) * 0.05
        const idxS = start + i
        if (idxS >= len) break
        const pan = idx % 2 === 0 ? 0.28 : -0.28
        L[idxS] += s * env * 0.16 * (1 - pan)
        R[idxS] += s * env * 0.16 * (1 + pan)
      }
    })

    // bass
    ;[0, 2].forEach((b) => {
      const f = midi(chord[0] - 24)
      const start = barStart + Math.floor(b * beat * sr)
      const dur = Math.floor(beat * 0.9 * sr)
      for (let i = 0; i < dur; i++) {
        const t = i / sr
        const env = Math.exp(-t * 2.6)
        const s = Math.sin(2 * Math.PI * f * t) * 0.5 + Math.sin(2 * Math.PI * f * 2 * t) * 0.12
        const idxS = start + i
        if (idxS >= len) break
        L[idxS] += s * env * 0.34
        R[idxS] += s * env * 0.34
      }
    })

    // arpeggio
    for (let step = 0; step < 8; step++) {
      const note = chord[(step * 2) % chord.length] + 12
      const f = midi(note)
      const start = barStart + Math.floor(step * (beat / 2) * sr)
      const dur = Math.floor(sr * 0.26)
      for (let i = 0; i < dur; i++) {
        const t = i / sr
        const env = Math.exp(-t * 14) * 0.9
        const s =
          Math.sin(2 * Math.PI * f * t) * 0.4 +
          Math.sin(2 * Math.PI * f * 3.01 * t) * 0.06
        const idxS = start + i
        if (idxS >= len) break
        const pan = step % 2 === 0 ? -0.42 : 0.42
        L[idxS] += s * env * 0.19 * (1 - pan)
        R[idxS] += s * env * 0.19 * (1 + pan)
      }
    }

    // drums
    for (let step = 0; step < 8; step++) {
      const start = barStart + Math.floor(step * (beat / 2) * sr)
      if (step % 4 === 0 || step === 6) {
        const dur = Math.floor(sr * 0.24)
        for (let i = 0; i < dur; i++) {
          const t = i / sr
          const f = 120 * Math.exp(-t * 22) + 44
          const env = Math.exp(-t * 12)
          const s = Math.sin(2 * Math.PI * f * t) * env
          const idxS = start + i
          if (idxS >= len) break
          L[idxS] += s * 0.5
          R[idxS] += s * 0.5
        }
      }
      if (step % 4 === 2) {
        const dur = Math.floor(sr * 0.16)
        for (let i = 0; i < dur; i++) {
          const t = i / sr
          const env = Math.exp(-t * 26)
          const s = (noise() * 2 - 1) * env * 0.34
          const idxS = start + i
          if (idxS >= len) break
          L[idxS] += s * 0.55
          R[idxS] += s * 0.55
        }
      }
      // hat
      const hatDur = Math.floor(sr * 0.045)
      for (let i = 0; i < hatDur; i++) {
        const t = i / sr
        const env = Math.exp(-t * 90)
        const n = noise() * 2 - 1
        const s = n * env * 0.12
        const idxS = start + i
        if (idxS >= len) break
        L[idxS] += s * 0.7
        R[idxS] += s * 0.7
      }
    }
  }

  for (let i = 0; i < len; i++) {
    L[i] = Math.tanh(L[i] * 1.15)
    R[i] = Math.tanh(R[i] * 1.15)
  }
  const edge = Math.floor(sr * 0.02)
  for (let i = 0; i < edge; i++) {
    const g = i / edge
    L[i] *= g
    R[i] *= g
    L[len - 1 - i] *= g
    R[len - 1 - i] *= g
  }

  const res: [Float32Array, Float32Array] = [L, R]
  cache.set(sr, res)
  return res
}

export class AudioEngine {
  private channels = new Map<string, Channel>()
  private workletUrl: string | null = null
  private state: State | null = null
  private micStream: MediaStream | null = null
  private systemStream: MediaStream | null = null
  private buffers: Buffers = { demo: null, file: null }
  private playToken = 0
  private started = false
  private recorder: MediaRecorder | null = null
  private recorderChunks: Blob[] = []
  private recorderSink: MediaStreamAudioDestinationNode | null = null
  started$ = false

  /** Called by the store on every state change. */
  sync(state: State) {
    this.state = state
    if (!this.started) return
    // a device that is gone from the session must not keep a live graph
    const present = new Set(state.devices.map((d) => d.id))
    for (const [id, ch] of [...this.channels.entries()]) {
      if (!ch || present.has(id)) continue
      try {
        ch.sink.disconnect()
        ch.input.disconnect()
        void ch.ctx.close()
      } catch {
        /* already torn down */
      }
      this.channels.delete(id)
    }
    for (const device of state.devices) {
      const ch = this.channels.get(device.id)
      if (!ch) {
        void this.createChannel(device)
        continue
      }
      this.applyDevice(ch, device, state)
    }
    this.applyAllRoutes(state)
  }

  async start() {
    if (this.started) return
    this.started = true
    this.started$ = true
    if (this.state) this.sync(this.state)
  }

  private async ensureWorklet() {
    if (this.workletUrl) return this.workletUrl
    const blob = new Blob([PITCH_WORKLET], { type: 'application/javascript' })
    this.workletUrl = URL.createObjectURL(blob)
    return this.workletUrl
  }

  private async createChannel(device: Device) {
    const key = device.id
    if (this.channels.has(key)) return
    // placeholder to avoid duplicate concurrent creation
    this.channels.set(key, null as unknown as Channel)

    let ctx: AudioContext
    let real = false
    const sinkId = this.realSinks[device.id]
    try {
      ctx = sinkId
        ? new AudioContext({ sinkId, latencyHint: 'playback' } as AudioContextOptions)
        : new AudioContext({ latencyHint: 'playback' })
      real = !!sinkId
    } catch {
      ctx = new AudioContext({ latencyHint: 'playback' })
      real = false
    }
    if (ctx.state === 'suspended') await ctx.resume().catch(() => {})

    const input = ctx.createGain()
    const src: Record<SourceId, GainNode> = {
      demo: ctx.createGain(),
      mic: ctx.createGain(),
      system: ctx.createGain(),
      file: ctx.createGain(),
    }
    const eq = BANDS.map((f, i) => {
      const node = ctx.createBiquadFilter()
      node.type = i === 0 ? 'lowshelf' : i === BANDS.length - 1 ? 'highshelf' : 'peaking'
      node.frequency.value = f
      node.Q.value = 1.1
      node.gain.value = 0
      return node
    })
    const delay = ctx.createDelay(1)
    const pan = ctx.createStereoPanner()
    const vol = ctx.createGain()
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 2048
    analyser.smoothingTimeConstant = 0.72
    const sink = ctx.createGain()
    const connected = false

    const voiceIn = ctx.createGain()
    const voiceOut = ctx.createGain()
    const dry = ctx.createGain()
    const wet = ctx.createGain()
    const drive = ctx.createWaveShaper()
    const tone = ctx.createBiquadFilter()
    tone.type = 'highshelf'
    tone.frequency.value = 3200
    const formant = ctx.createBiquadFilter()
    formant.type = 'peaking'
    formant.frequency.value = 1500
    formant.Q.value = 1.2

    let voiceNode: AudioWorkletNode | null = null
    try {
      const url = await this.ensureWorklet()
      const worklet = ctx.audioWorklet as unknown as Record<string, boolean>
      if (!worklet['__chorus']) {
        await ctx.audioWorklet.addModule(url)
        worklet['__chorus'] = true
      }
      voiceNode = new AudioWorkletNode(ctx, 'pitch-shift', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [1],
      })
    } catch {
      voiceNode = null
    }

    // main chain
    let node: AudioNode = input
    for (const filter of eq) {
      node.connect(filter)
      node = filter
    }
    node.connect(delay)
    delay.connect(pan)
    pan.connect(analyser)
    analyser.connect(vol)
    vol.connect(sink)
    sink.gain.value = 0

    // source fan-in (voice processed mic)
    voiceIn.connect(dry)
    voiceIn.connect(formant)
    formant.connect(drive)
    if (voiceNode) {
      dry.connect(voiceOut)
      formant.disconnect()
      voiceIn.connect(voiceNode)
      voiceNode.connect(drive)
      drive.connect(tone)
      tone.connect(wet)
      wet.connect(voiceOut)
    } else {
      dry.disconnect()
      voiceIn.connect(voiceOut)
    }
    voiceOut.connect(input)
    for (const id of Object.keys(src) as SourceId[]) {
      src[id].connect(id === 'mic' ? voiceIn : input)
      src[id].gain.value = 0
    }

    const ch: Channel = {
      ctx,
      input,
      src,
      eq,
      delay,
      pan,
      vol,
      analyser,
      sink,
      real,
      connected,
      voice: { in: voiceIn, out: voiceOut, dry, wet, node: voiceNode, drive, tone, formant },
      demo: null,
      file: null,
    }
    this.channels.set(key, ch)

    // make sure the demo buffer exists now that we have a context, and start
    // playback if transport is already on (channels are created lazily, so the
    // initial setTransport() may have run before any channel existed)
    this.initDemoSource()
    if (this.state?.transport) {
      this.startBuffer(ch, 'demo')
      if (this.buffers.file) this.startBuffer(ch, 'file')
    }

    // stream sources
    if (this.micStream) this.attachStream(ch, 'mic', this.micStream)
    if (this.systemStream) this.attachStream(ch, 'system', this.systemStream)
    if (this.state) {
      this.applyDevice(ch, device, this.state)
      if (this.state.transport && this.buffers.demo) this.startBuffer(ch, 'demo')
      if (this.state.transport && this.buffers.file) this.startBuffer(ch, 'file')
    }
  }

  realSinks: Record<string, string> = {}

  /** Only the first enabled output may reach the default speakers when no real sink is available. */
  private isPrimary(id: string) {
    const first = this.state?.devices.find((d) => d.enabled)
    return first?.id === id
  }

  private applyDevice(ch: Channel, device: Device, state: State) {
    const now = ch.ctx.currentTime
    const ramp = (param: AudioParam, value: number) => {
      param.cancelScheduledValues(now)
      param.setTargetAtTime(value, now, 0.015)
    }
    const audible = device.enabled && !state.muted
    const gain = audible ? (device.volume / 100) * (state.master / 100) : 0
    ramp(ch.vol.gain, gain)
    ramp(ch.delay.delayTime, Math.min(1, device.latency / 1000))
    ramp(ch.pan.pan, Math.max(-1, Math.min(1, device.pan)))
    const shouldOutput = ch.real || this.isPrimary(device.id)
    if (shouldOutput && !ch.connected) {
      ch.sink.connect(ch.ctx.destination)
      ch.connected = true
    }
    ramp(ch.sink.gain, shouldOutput ? 1 : 0)
    device.eq.forEach((value, i) => {
      const filter = ch.eq[i]
      if (filter) ramp(filter.gain, device.eqOn ? value : 0)
    })
    this.applyVoice(ch, state.voice)
  }

  private applyVoice(ch: Channel, voice: VoiceState) {
    const now = ch.ctx.currentTime
    const on = voice.enabled
    ch.voice.dry.gain.setTargetAtTime(on ? 1 - voice.mix / 100 : 1, now, 0.02)
    ch.voice.wet.gain.setTargetAtTime(on ? voice.mix / 100 : 0, now, 0.02)
    if (!on) return
    if (ch.voice.node) {
      const pitch = ch.voice.node.parameters.get('pitch')
      const mix = ch.voice.node.parameters.get('mix')
      const robot = ch.voice.node.parameters.get('robot')
      pitch?.setTargetAtTime(voice.pitch, now, 0.03)
      mix?.setTargetAtTime(1, now, 0.03)
      robot?.setTargetAtTime(voice.robot / 100, now, 0.03)
    }
    ch.voice.dry.gain.setTargetAtTime(on ? Math.max(0, 1 - voice.mix / 100) : 1, now, 0.02)
    ch.voice.formant.gain.setTargetAtTime(voice.formant * 2.4, now, 0.03)
    ch.voice.tone.gain.setTargetAtTime(voice.tone * 0.18, now, 0.03)
    const curve = new Float32Array(1024)
    const k = 1 + voice.drive * 1.6
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1
      curve[i] = Math.tanh(k * x) / Math.tanh(k)
    }
    ch.voice.drive.curve = curve
  }

  private applyAllRoutes(state: State) {
    const now = performance.now()
    void now
    for (const [id, ch] of this.channels) {
      if (!ch) continue
      const device = state.devices.find((d) => d.id === id)
      if (!device) continue
      const t = ch.ctx.currentTime
      for (const sid of Object.keys(state.sources) as SourceId[]) {
        const source = state.sources[sid]
        const routed = source.routing[id] !== false && source.active
        const g = routed ? source.volume / 100 : 0
        ch.src[sid].gain.setTargetAtTime(g, t, 0.02)
      }
    }
  }

  private attachStream(ch: Channel, id: SourceId, stream: MediaStream) {
    const stream2 = new MediaStream(stream.getAudioTracks())
    const node = ch.ctx.createMediaStreamSource(stream2)
    node.connect(ch.src[id])
  }

  private startBuffer(ch: Channel, id: 'demo' | 'file') {
    const buf = this.buffers[id]
    if (!buf) return
    this.stopBuffer(ch, id)
    const source = ch.ctx.createBufferSource()
    source.buffer = buf
    source.loop = true
    source.connect(ch.src[id])
    source.start(ch.ctx.currentTime + 0.04)
    ch[id] = source
  }

  private stopBuffer(ch: Channel, id: 'demo' | 'file') {
    const source = ch[id]
    if (source) {
      try {
        source.stop()
      } catch {
        /* already stopped */
      }
      source.disconnect()
      ch[id] = null
    }
  }

  private bufferFor(sr: number): AudioBuffer {
    const ctx = [...this.channels.values()].find(Boolean)?.ctx
    if (!ctx) throw new Error('engine not ready')
    const buffer = ctx.createBuffer(2, Math.ceil(sr * 5.4), sr)
    return buffer
  }

  initDemoSource() {
    const ctx = [...this.channels.values()].find(Boolean)?.ctx
    if (!ctx || this.buffers.demo) return
    const [l, r] = buildDemo(ctx.sampleRate)
    const buffer = ctx.createBuffer(2, l.length, ctx.sampleRate)
    buffer.copyToChannel(new Float32Array(l), 0)
    buffer.copyToChannel(new Float32Array(r), 1)
    this.buffers.demo = buffer
  }

  setTransport(playing: boolean) {
    if (playing && !this.buffers.demo) this.initDemoSource()
    for (const ch of this.channels.values()) {
      if (!ch) continue
      if (playing) {
        this.startBuffer(ch, 'demo')
        if (this.buffers.file) this.startBuffer(ch, 'file')
      } else {
        this.stopBuffer(ch, 'demo')
        this.stopBuffer(ch, 'file')
      }
    }
  }

  async loadFile(file: File) {
    this.initDemoSource()
    const ctx = [...this.channels.values()].find(Boolean)?.ctx
    if (!ctx) return
    const data = await file.arrayBuffer()
    this.buffers.file = await ctx.decodeAudioData(data)
    if (this.state?.transport) {
      for (const ch of this.channels.values()) if (ch) this.startBuffer(ch, 'file')
    }
  }

  async enableMic(on: boolean, noiseSuppression: boolean) {
    if (!on) {
      this.micStream?.getTracks().forEach((t) => t.stop())
      this.micStream = null
      for (const ch of this.channels.values()) if (ch) ch.src.mic.gain.value = 0
      return false
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression,
          autoGainControl: true,
        },
      })
      this.micStream = stream
      for (const ch of this.channels.values()) {
        if (ch) this.attachStream(ch, 'mic', stream)
      }
      return true
    } catch {
      return false
    }
  }

  async enableSystem(on: boolean) {
    if (!on) {
      this.systemStream?.getTracks().forEach((t) => t.stop())
      this.systemStream = null
      return false
    }
    try {
      const stream = await (navigator.mediaDevices as any).getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })
      // audio-only capture: drop the video track immediately
      stream.getVideoTracks().forEach((t: MediaStreamTrack) => t.stop())
      if (!stream.getAudioTracks().length) return false
      this.systemStream = new MediaStream(stream.getAudioTracks())
      for (const ch of this.channels.values()) {
        if (ch) this.attachStream(ch, 'system', this.systemStream)
      }
      return true
    } catch {
      return false
    }
  }

  /** Plays a short confirmation chirp through one output channel. */
  testTone(id: string) {
    const ch = this.channels.get(id)
    if (!ch) return false
    const now = ch.ctx.currentTime
    const osc = ch.ctx.createOscillator()
    const gain = ch.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)
    osc.connect(gain)
    gain.connect(ch.input)
    osc.start(now)
    osc.stop(now + 0.55)
    return true
  }

  analyserFor(id: string): AnalyserNode | null {
    return this.channels.get(id)?.analyser ?? null
  }

  spectrum(): AnalyserNode | null {
    for (const ch of this.channels.values()) {
      if (ch?.analyser) return ch.analyser
    }
    return null
  }

  /** Exposes the decoded file buffer (if any) for waveform rendering. */
  fileBuffer(): AudioBuffer | null {
    return this.buffers.file
  }

  /** Exposes the demo buffer for waveform rendering. */
  demoBuffer(): AudioBuffer | null {
    return this.buffers.demo
  }

  sampleRate(): number {
    const ch = [...this.channels.values()].find(Boolean)
    return ch?.ctx.sampleRate ?? 48000
  }

  channelCount(): number {
    return [...this.channels.values()].filter(Boolean).length
  }

  async discoverSinks() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices()
      const outputs = devices.filter((d) => d.kind === 'audiooutput' && d.deviceId && d.deviceId !== 'default')
      return outputs
    } catch {
      return []
    }
  }

  suspend() {
    for (const ch of this.channels.values()) if (ch) void ch.ctx.suspend()
  }

  resume() {
    for (const ch of this.channels.values()) if (ch) void ch.ctx.resume()
  }

  /**
   * Runs after waking from sleep, a device change or a regained focus: any
   * context the OS suspended is resumed, and a stopped buffer is restarted.
   */
  unlock() {
    for (const ch of this.channels.values()) {
      if (!ch) continue
      if (ch.ctx.state === 'suspended') void ch.ctx.resume().catch(() => {})
      if (this.state?.transport) {
        if (!ch.demo && this.buffers.demo) this.startBuffer(ch, 'demo')
        if (!ch.file && this.buffers.file) this.startBuffer(ch, 'file')
      }
    }
  }

  /** Live view of each output graph, used by the UI and the diagnostics card. */
  health(): Record<
    string,
    { real: boolean; connected: boolean; state: AudioContextState; latency: number }
  > {
    const out: Record<string, { real: boolean; connected: boolean; state: AudioContextState; latency: number }> = {}
    for (const [id, ch] of this.channels) {
      if (!ch) continue
      out[id] = {
        real: ch.real,
        connected: ch.connected,
        state: ch.ctx.state,
        latency: Math.round(
          ((ch.ctx.baseLatency || 0) + ((ch.ctx as unknown as { outputLatency?: number }).outputLatency || 0)) *
            1000,
        ),
      }
    }
    return out
  }

  isConnected(id: string) {
    return !!this.channels.get(id)?.connected
  }

  isReal(id: string) {
    return new Set(
      [...this.channels.entries()].filter(([, ch]) => ch?.real).map(([key]) => key),
    ).has(id)
  }

  /**
   * Measures the round trip of one output with the microphone: a short click is
   * played through the device, the mic capture is watched for its onset, and the
   * result is trimmed by the engine's own reported latency. Returns ms or null
   * when the click was not heard.
   */
  async calibrate(id: string): Promise<number | null> {
    const ch = this.channels.get(id)
    if (!ch) return null
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
    } catch {
      return null
    }
    try {
      const ctx = ch.ctx
      await ctx.resume().catch(() => {})
      const source = ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks()))
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 512
      const silent = ctx.createGain()
      silent.gain.value = 0
      source.connect(analyser)
      analyser.connect(silent)
      silent.connect(ctx.destination)

      const clickAt = ctx.currentTime + 0.25
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(1800, clickAt)
      env.gain.setValueAtTime(0.0001, clickAt)
      env.gain.exponentialRampToValueAtTime(0.35, clickAt + 0.005)
      env.gain.exponentialRampToValueAtTime(0.0001, clickAt + 0.06)
      osc.connect(env)
      env.connect(ch.input)
      osc.start(clickAt)
      osc.stop(clickAt + 0.08)

      const data = new Float32Array(analyser.fftSize)
      const deadline = performance.now() + 2000
      let peakAt: number | null = null
      let peak = 0
      while (performance.now() < deadline && ctx.currentTime < clickAt + 1.3) {
        await new Promise((resolve) => setTimeout(resolve, 8))
        if (ctx.currentTime < clickAt) continue
        analyser.getFloatTimeDomainData(data)
        let sum = 0
        let max = 0
        for (let i = 0; i < data.length; i++) {
          const v = Math.abs(data[i])
          sum += v * v
          if (v > max) max = v
        }
        const rms = Math.sqrt(sum / data.length)
        if (max > 0.02 && rms > peak) {
          peak = rms
          peakAt = ctx.currentTime - data.length / ctx.sampleRate / 2
        }
      }

      source.disconnect()
      analyser.disconnect()
      silent.disconnect()
      if (peakAt === null) return null
      const roundTrip = (peakAt - clickAt) * 1000
      const base =
        ((ctx.baseLatency || 0) + ((ctx as unknown as { outputLatency?: number }).outputLatency || 0)) * 1000
      return Math.max(0, Math.min(250, Math.round((roundTrip - base) / 5) * 5))
    } catch {
      return null
    } finally {
      stream.getTracks().forEach((track) => track.stop())
    }
  }

  /** Records the master mix of the first output graph while the session runs. */
  async startRecording(): Promise<boolean> {
    if (this.recorder) return false
    const ch = [...this.channels.values()].find(Boolean)
    if (!ch || typeof MediaRecorder === 'undefined') return false
    await ch.ctx.resume().catch(() => {})
    const dest = ch.ctx.createMediaStreamDestination()
    ch.sink.connect(dest)
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm'
    try {
      const recorder = new MediaRecorder(dest.stream, { mimeType: mime })
      this.recorderChunks = []
      recorder.ondataavailable = (event) => {
        if (event.data.size) this.recorderChunks.push(event.data)
      }
      recorder.start(500)
      this.recorder = recorder
      this.recorderSink = dest
      return true
    } catch {
      dest.disconnect()
      return false
    }
  }

  stopRecording(): Promise<Blob | null> {
    const recorder = this.recorder
    if (!recorder) return Promise.resolve(null)
    return new Promise((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(this.recorderChunks, {
          type: recorder.mimeType || 'audio/webm',
        })
        this.recorder = null
        this.recorderChunks = []
        this.recorderSink?.disconnect()
        this.recorderSink = null
        resolve(blob.size ? blob : null)
      }
      recorder.stop()
    })
  }

  get isRecording() {
    return !!this.recorder
  }
}

export const engine = new AudioEngine()

export function devicesFromOutputs(outputs: MediaDeviceInfo[]): Device[] {
  return outputs.map((o, index) => {
    const rawLabel = (o.label || '').trim()
    const label = rawLabel || `Output ${index + 1}${o.deviceId ? ` (${o.deviceId.slice(0, 6)})` : ''}`
    const lower = label.toLowerCase()
    const kind: Device['kind'] =
      lower.includes('bluetooth') || lower.includes('airpods') || lower.includes('wh-') || lower.includes('wf-')
        ? 'bluetooth'
        : lower.includes('hdmi')
          ? 'hdmi'
          : lower.includes('usb')
            ? 'usb'
            : 'aux'
    return {
      id: `out-${o.deviceId || index}`,
      name: label,
      detail: label,
      kind,
      volume: 70,
      latency: 0,
      pan: 0,
      eqOn: false,
      battery: null,
      real: true,
      enabled: index < 2,
      eq: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    }
  })
}

export function pickRealSinks(
  devices: Device[],
  outputs: MediaDeviceInfo[],
): Record<string, string> {
  const map: Record<string, string> = {}
  const usable = outputs.filter((o) => o.deviceId && o.deviceId !== 'default')
  devices.forEach((device, index) => {
    const match = usable[index] ?? (index === 0 ? usable[0] : undefined)
    if (match) map[device.id] = match.deviceId
  })
  return map
}

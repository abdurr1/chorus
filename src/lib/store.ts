import { useSyncExternalStore } from 'react'
import { EQ_PRESETS, PROFILE_PRESETS, VOICE_PRESETS } from './presets'
import type { Device, DeviceKind, SourceId, State, ViewId } from './types'

const eqFrom = (id: string) =>
  [...(EQ_PRESETS.find((p) => p.id === id)?.gains ?? EQ_PRESETS[0].gains)]

const blankRouting = (devices: Device[], value: boolean) =>
  Object.fromEntries(devices.map((d) => [d.id, value]))

function initialDevices(): Device[] {
  const base: Array<Omit<Device, 'eq' | 'enabled'>> = [
    {
      id: 'airpods-max',
      name: 'AirPods Max',
      detail: 'Bluetooth 5.3 · Output A',
      kind: 'bluetooth',
      volume: 78,
      latency: 45,
      pan: -0.15,
      eqOn: true,
      battery: 80,
      real: false,
    },
    {
      id: 'sony-xm5',
      name: 'Sony WH-1000XM5',
      detail: 'Bluetooth 5.2 · Output B',
      kind: 'bluetooth',
      volume: 66,
      latency: 0,
      pan: 0.15,
      eqOn: true,
      battery: 64,
      real: false,
    },
    {
      id: 'bose-ultra',
      name: 'Bose QuietComfort Ultra',
      detail: 'Bluetooth 5.3 · Output C',
      kind: 'bluetooth',
      volume: 60,
      latency: 20,
      pan: 0,
      eqOn: false,
      battery: 91,
      real: false,
    },
    {
      id: 'hd600-dac',
      name: 'Sennheiser HD 600',
      detail: 'USB DAC · 48 kHz',
      kind: 'usb',
      volume: 72,
      latency: 0,
      pan: 0,
      eqOn: false,
      battery: null,
      real: false,
    },
    {
      id: 'sonos-beam',
      name: 'Sonos Beam',
      detail: 'HDMI eARC · Living room',
      kind: 'hdmi',
      volume: 58,
      latency: 60,
      pan: 0,
      eqOn: true,
      battery: null,
      real: false,
    },
    {
      id: 'jabra-evolve',
      name: 'Jabra Evolve2 65',
      detail: 'USB-C · Comms headset',
      kind: 'usb',
      volume: 70,
      latency: 0,
      pan: 0.35,
      eqOn: false,
      battery: 47,
      real: false,
    },
  ]
  return base.map((device, index) => ({
    ...device,
    enabled: index < 2,
    eq: eqFrom(index === 0 ? 'cinema' : 'flat'),
  }))
}

function initialState(): State {
  const devices = initialDevices()
  return {
    page: 'landing',
    view: 'mixer',
    devices,
    sources: {
      demo: {
        id: 'demo',
        name: 'Session Audio',
        hint: 'Built-in lo-fi reference loop',
        active: true,
        volume: 85,
        routing: blankRouting(devices, true),
      },
      mic: {
        id: 'mic',
        name: 'Microphone',
        hint: 'Headset mic · voice changer armed',
        active: false,
        volume: 80,
        routing: blankRouting(devices, true),
      },
      system: {
        id: 'system',
        name: 'System / Browser',
        hint: 'Capture a tab or an app window',
        active: false,
        volume: 90,
        routing: blankRouting(devices, true),
      },
      file: {
        id: 'file',
        name: 'Media File',
        hint: 'Drop an MP3, WAV or FLAC',
        active: false,
        volume: 85,
        routing: blankRouting(devices, true),
      },
    },
    voice: {
      enabled: false,
      preset: 'natural',
      pitch: 0,
      mix: 100,
      robot: 0,
      formant: 0,
      tone: 0,
      drive: 0,
      noiseSuppression: true,
      monitor: false,
    },
    master: 82,
    muted: false,
    activeProfile: 'movie',
    bridge: {
      enabled: false,
      scanning: false,
      peer: 'ABDUR-LAPTOP',
      pin: '4192',
      joined: false,
      mode: 'stereo',
      localVolume: 80,
      remoteVolume: 62,
      remoteFile: null,
    },
    accent: '#e8a33d',
    reducedMotion: false,
    running: false,
    transport: false,
    demoMode: false,
    onboarded: false,
  }
}

const VIEWS: ViewId[] = ['mixer', 'eq', 'voice', 'profiles', 'bridge', 'devices', 'settings']

const STORAGE_KEY = 'chorus.state.v1'

class Store {
  private state: State = initialState()
  private listeners = new Set<() => void>()
  private engineSync: ((s: State) => void) | null = null

  constructor() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const saved = JSON.parse(raw)
        if (saved && saved.devices) {
          this.state = {
            ...this.state,
            ...saved,
            page: 'landing',
            view: VIEWS.includes(saved.view) ? saved.view : 'mixer',
            transport: false,
            running: false,
            bridge: { ...this.state.bridge, ...(saved.bridge ?? {}), scanning: false },
            sources: {
              ...this.state.sources,
              ...(saved.sources ?? {}),
              mic: { ...this.state.sources.mic, ...(saved.sources?.mic ?? {}), active: false },
              system: {
                ...this.state.sources.system,
                ...(saved.sources?.system ?? {}),
                active: false,
              },
              file: { ...this.state.sources.file, ...(saved.sources?.file ?? {}), active: false },
            },
          }
        }
      }
    } catch {
      /* ignore corrupt storage */
    }
  }

  bindEngine(fn: (s: State) => void) {
    this.engineSync = fn
    fn(this.state)
  }

  get = () => this.state

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private commit(next: State, persist = true) {
    this.state = next
    this.engineSync?.(next)
    if (persist) {
      try {
        const snapshot = { ...next, page: 'landing', transport: false, running: false, view: next.view }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
      } catch {
        /* storage may be full or blocked */
      }
    }
    this.listeners.forEach((l) => l())
  }

  set(patch: Partial<State>, persist = true) {
    this.commit({ ...this.state, ...patch }, persist)
  }

  setView(view: ViewId) {
    this.commit({ ...this.state, view, page: 'studio' }, false)
  }

  enterStudio() {
    this.commit({ ...this.state, page: 'studio', running: true }, false)
  }

  leaveStudio() {
    this.commit({ ...this.state, page: 'landing', running: false }, false)
  }

  updateDevice(id: string, patch: Partial<Device>) {
    this.commit({
      ...this.state,
      devices: this.state.devices.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    })
  }

  toggleDevice(id: string) {
    this.commit({
      ...this.state,
      devices: this.state.devices.map((d) => (d.id === id ? { ...d, enabled: !d.enabled } : d)),
    })
  }

  setBand(id: string, index: number, value: number) {
    this.commit({
      ...this.state,
      devices: this.state.devices.map((d) => {
        if (d.id !== id) return d
        const eq = [...d.eq]
        eq[index] = value
        return { ...d, eq, eqOn: true }
      }),
    })
  }

  applyEq(id: string, presetId: string) {
    this.commit({
      ...this.state,
      devices: this.state.devices.map((d) =>
        d.id === id ? { ...d, eq: eqFrom(presetId), eqOn: true } : d,
      ),
    })
  }

  setSourceLevel(id: SourceId, volume: number) {
    this.commit({
      ...this.state,
      sources: { ...this.state.sources, [id]: { ...this.state.sources[id], volume } },
    })
  }

  toggleSource(id: SourceId) {
    const source = this.state.sources[id]
    this.commit({
      ...this.state,
      sources: {
        ...this.state.sources,
        [id]: { ...source, active: !source.active },
      },
    })
  }

  toggleRoute(sourceId: SourceId, deviceId: string) {
    const source = this.state.sources[sourceId]
    this.commit({
      ...this.state,
      sources: {
        ...this.state.sources,
        [sourceId]: {
          ...source,
          routing: { ...source.routing, [deviceId]: !(source.routing[deviceId] !== false) },
        },
      },
    })
  }

  setVoice(patch: Partial<State['voice']>) {
    this.commit({ ...this.state, voice: { ...this.state.voice, ...patch } })
  }

  applyVoicePreset(id: string) {
    const preset = VOICE_PRESETS.find((v) => v.id === id)
    if (!preset) return
    this.commit({
      ...this.state,
      voice: {
        ...this.state.voice,
        preset: id,
        enabled: id !== 'natural',
        pitch: preset.pitch,
        formant: preset.formant,
        robot: preset.robot,
        tone: preset.tone,
        drive: preset.drive,
        mix: preset.mix,
      },
    })
  }

  setMaster(value: number) {
    this.commit({ ...this.state, master: value })
  }

  toggleMute() {
    this.commit({ ...this.state, muted: !this.state.muted })
  }

  setTransport(playing: boolean) {
    this.commit({ ...this.state, transport: playing }, false)
  }

  applyProfile(id: string) {
    const profile = PROFILE_PRESETS.find((p) => p.id === id)
    if (!profile) return
    const devices = this.state.devices.map((device) => {
      const patch = profile.deviceState[device.id]
      if (!patch) return device
      return {
        ...device,
        enabled: patch.enabled,
        volume: patch.volume,
        latency: patch.latency,
        pan: patch.pan,
        eq: eqFrom(patch.eq),
        eqOn: patch.eq !== 'flat',
      }
    })
    this.commit({
      ...this.state,
      devices,
      master: profile.master,
      activeProfile: id,
      accent: profile.accent,
    })
  }

  setBridge(patch: Partial<State['bridge']>) {
    this.commit({ ...this.state, bridge: { ...this.state.bridge, ...patch } })
  }

  addDevice(kind: DeviceKind, name: string, detail: string) {
    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36).slice(-4)}`
    const device: Device = {
      id,
      name,
      detail,
      kind,
      enabled: true,
      volume: 70,
      latency: 0,
      pan: 0,
      eqOn: false,
      eq: eqFrom('flat'),
      battery: kind === 'bluetooth' ? 100 : null,
      real: false,
    }
    const devices = [...this.state.devices, device]
    const sources = { ...this.state.sources }
    ;(Object.keys(sources) as SourceId[]).forEach((sid) => {
      sources[sid] = { ...sources[sid], routing: { ...sources[sid].routing, [id]: true } }
    })
    this.commit({ ...this.state, devices, sources })
  }

  setDevices(devices: Device[]) {
    const sources = Object.fromEntries(
      (Object.keys(this.state.sources) as SourceId[]).map((sid) => [
        sid,
        { ...this.state.sources[sid], routing: blankRouting(devices, true) },
      ]),
    ) as State['sources']
    this.commit({ ...this.state, devices, sources })
  }

  /**
   * Reconciles a fresh enumeration without throwing away the user's mix:
   * devices that still exist keep their volume/EQ/latency and routing, new
   * ones come in with defaults, and vanished real outputs are dropped.
   */
  mergeDevices(next: Device[]) {
    const byId = new Map(next.map((d) => [d.id, d]))
    const devices = this.state.devices
      .filter((d) => !d.real || byId.has(d.id))
      .map((d) => {
        const fresh = byId.get(d.id)
        return fresh ? { ...d, name: fresh.name, detail: fresh.detail, kind: fresh.kind } : d
      })
    for (const fresh of next) {
      if (!devices.some((d) => d.id === fresh.id)) devices.push(fresh)
    }
    const sources = { ...this.state.sources }
    for (const sid of Object.keys(sources) as SourceId[]) {
      const routing = { ...sources[sid].routing }
      for (const device of devices) if (routing[device.id] === undefined) routing[device.id] = true
      sources[sid] = { ...sources[sid], routing }
    }
    this.commit({ ...this.state, devices, sources })
  }

  setDemoMode(demoMode: boolean) {
    this.commit({ ...this.state, demoMode })
  }

  setOnboarded(onboarded: boolean) {
    this.commit({ ...this.state, onboarded })
  }

  removeDevice(id: string) {
    this.commit({
      ...this.state,
      devices: this.state.devices.filter((d) => d.id !== id),
    })
  }

  setAccent(accent: string) {
    this.commit({ ...this.state, accent })
  }

  setReducedMotion(reducedMotion: boolean) {
    this.commit({ ...this.state, reducedMotion })
  }

  reset() {
    localStorage.removeItem(STORAGE_KEY)
    // keep the user where they are — only the session data goes back to factory
    const fresh = initialState()
    this.commit({ ...fresh, page: this.state.page, view: this.state.view }, false)
  }
}

export const store = new Store()

export function useChorus(): State {
  return useSyncExternalStore(store.subscribe, store.get, store.get)
}

export const activeDevices = (state: State) => state.devices.filter((d) => d.enabled)
export const maxLatency = (state: State) =>
  state.devices.filter((d) => d.enabled).reduce((m, d) => Math.max(m, d.latency), 0)

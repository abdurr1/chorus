export type DeviceKind = 'bluetooth' | 'usb' | 'aux' | 'hdmi'

export interface Device {
  id: string
  name: string
  detail: string
  kind: DeviceKind
  enabled: boolean
  volume: number
  latency: number
  pan: number
  eqOn: boolean
  eq: number[]
  battery: number | null
  real: boolean
}

export type SourceId = 'demo' | 'mic' | 'system' | 'file'

export interface Source {
  id: SourceId
  name: string
  hint: string
  active: boolean
  volume: number
  routing: Record<string, boolean>
}

export interface VoiceState {
  enabled: boolean
  preset: string
  pitch: number
  mix: number
  robot: number
  formant: number
  tone: number
  drive: number
  noiseSuppression: boolean
  monitor: boolean
}

export interface BridgeState {
  enabled: boolean
  scanning: boolean
  peer: string
  pin: string
  joined: boolean
  mode: 'stereo' | 'split'
  localVolume: number
  remoteVolume: number
  remoteFile: string | null
}

export type ViewId =
  | 'mixer'
  | 'eq'
  | 'voice'
  | 'profiles'
  | 'bridge'
  | 'devices'
  | 'settings'

export interface State {
  page: 'landing' | 'studio'
  view: ViewId
  devices: Device[]
  sources: Record<SourceId, Source>
  voice: VoiceState
  master: number
  muted: boolean
  activeProfile: string
  bridge: BridgeState
  accent: string
  reducedMotion: boolean
  running: boolean
  transport: boolean
  /** no real audio outputs were reported, so the demo room is in use */
  demoMode: boolean
  /** the guided first-run audio check has been completed or skipped */
  onboarded: boolean
}

export const BANDS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]

export const bandLabel = (f: number) =>
  f >= 1000 ? `${f / 1000}k` : `${f}`

export interface EqPreset {
  id: string
  name: string
  blurb: string
  gains: number[]
}

const flat = () => [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]

export const EQ_PRESETS: EqPreset[] = [
  { id: 'flat', name: 'Flat', blurb: 'Reference', gains: flat() },
  {
    id: 'bass',
    name: 'Bass Boost',
    blurb: 'Sub-heavy',
    gains: [8, 7, 5.5, 3, 0.5, -1, -1.5, 0, 1.5, 2.5],
  },
  {
    id: 'vocal',
    name: 'Vocal Clarity',
    blurb: 'Dialogue first',
    gains: [-3, -2.5, -1, 1, 3.5, 5, 4, 2, -1, -2],
  },
  {
    id: 'cinema',
    name: 'Cinema',
    blurb: 'Wide & deep',
    gains: [6, 5, 3, 0, -1, 0, 1.5, 3, 4, 2],
  },
  {
    id: 'gaming',
    name: 'Gaming Footsteps',
    blurb: 'Positional cues',
    gains: [2, 1, -1, -2, 0, 2, 4.5, 5, 3, 0],
  },
  {
    id: 'podcast',
    name: 'Podcast',
    blurb: 'Speech forward',
    gains: [-4, -3, 0, 2.5, 3.5, 3, 2, 0.5, -1, -2.5],
  },
  {
    id: 'vinyl',
    name: 'Warm Vinyl',
    blurb: 'Soft top end',
    gains: [3, 2.5, 1.5, 1, 0.5, 0, -1, -2, -3.5, -5],
  },
  {
    id: 'night',
    name: 'Night Mode',
    blurb: 'Low-volume lift',
    gains: [4, 4, 3, 2, 1, 2, 1, -1, -3, -4],
  },
  {
    id: 'clarity',
    name: 'Audiophile',
    blurb: 'Neutral, tiny lift',
    gains: [0.5, 0, 0, 0, 0.5, 0.5, 0, 0.5, 0.5, 0],
  },
]

export interface VoicePreset {
  id: string
  name: string
  blurb: string
  pitch: number
  formant: number
  robot: number
  tone: number
  drive: number
  mix: number
}

export const VOICE_PRESETS: VoicePreset[] = [
  { id: 'natural', name: 'Natural', blurb: 'Unprocessed', pitch: 0, formant: 0, robot: 0, tone: 0, drive: 0, mix: 100 },
  { id: 'male', name: 'Male', blurb: '≈ 115 Hz', pitch: -3.5, formant: -2, robot: 0, tone: -10, drive: 0, mix: 100 },
  { id: 'female', name: 'Female', blurb: '≈ 200 Hz', pitch: 3.5, formant: 2, robot: 0, tone: 10, drive: 0, mix: 100 },
  { id: 'child', name: 'Child', blurb: '≈ 280 Hz', pitch: 7, formant: 4, robot: 0, tone: 18, drive: 0, mix: 100 },
  { id: 'deep-radio', name: 'Deep Radio', blurb: 'Late-night FM', pitch: -4.5, formant: -3, robot: 12, tone: -22, drive: 22, mix: 100 },
  { id: 'robot', name: 'Robot', blurb: 'Metallic vocoder', pitch: 0, formant: 0, robot: 100, tone: 6, drive: 12, mix: 100 },
  { id: 'anonymous', name: 'Anonymous', blurb: 'Fully masked', pitch: -6, formant: -8, robot: 45, tone: -6, drive: 8, mix: 100 },
  { id: 'walkie', name: 'Walkie-Talkie', blurb: 'Crackly radio', pitch: 1.5, formant: 3, robot: 28, tone: 30, drive: 46, mix: 100 },
  { id: 'monster', name: 'Monster', blurb: 'Sub-octave growl', pitch: -9, formant: -6, robot: 20, tone: -30, drive: 35, mix: 100 },
]

export interface ProfilePreset {
  id: string
  name: string
  tag: string
  blurb: string
  hotkey: string
  accent: string
  deviceState: Record<string, { enabled: boolean; volume: number; latency: number; pan: number; eq: string }>
  master: number
}

export const PROFILE_PRESETS: ProfilePreset[] = [
  {
    id: 'movie',
    name: 'Movie Night',
    tag: '2 headphones · +45 ms',
    blurb: 'Two pairs of headphones, lips in sync, popcorn-safe levels.',
    hotkey: '⌘1',
    accent: '#e8a33d',
    master: 82,
    deviceState: {
      'airpods-max': { enabled: true, volume: 78, latency: 45, pan: -0.15, eq: 'cinema' },
      'sony-xm5': { enabled: true, volume: 66, latency: 0, pan: 0.15, eq: 'cinema' },
      'bose-ultra': { enabled: false, volume: 60, latency: 20, pan: 0, eq: 'flat' },
      'hd600-dac': { enabled: false, volume: 70, latency: 0, pan: 0, eq: 'flat' },
      'sonos-beam': { enabled: false, volume: 55, latency: 60, pan: 0, eq: 'bass' },
      'jabra-evolve': { enabled: false, volume: 70, latency: 0, pan: 0, eq: 'vocal' },
    },
  },
  {
    id: 'gaming',
    name: 'Late-Night Gaming',
    tag: '2 outputs · voice split',
    blurb: 'Game audio in the DAC, Discord chat isolated in the comms headset.',
    hotkey: '⌘2',
    accent: '#5b8ec9',
    master: 74,
    deviceState: {
      'airpods-max': { enabled: false, volume: 70, latency: 0, pan: 0, eq: 'flat' },
      'sony-xm5': { enabled: false, volume: 66, latency: 0, pan: 0, eq: 'flat' },
      'bose-ultra': { enabled: false, volume: 60, latency: 20, pan: 0, eq: 'flat' },
      'hd600-dac': { enabled: true, volume: 82, latency: 0, pan: 0, eq: 'gaming' },
      'sonos-beam': { enabled: false, volume: 55, latency: 60, pan: 0, eq: 'flat' },
      'jabra-evolve': { enabled: true, volume: 58, latency: 12, pan: 0.35, eq: 'vocal' },
    },
  },
  {
    id: 'focus',
    name: 'Focus Work',
    tag: '1 output · −18 dB',
    blurb: 'Lo-fi at a steady working level, notifications pinned to the desk speaker.',
    hotkey: '⌘3',
    accent: '#8ea653',
    master: 62,
    deviceState: {
      'airpods-max': { enabled: false, volume: 70, latency: 0, pan: 0, eq: 'flat' },
      'sony-xm5': { enabled: true, volume: 60, latency: 0, pan: 0, eq: 'vocal' },
      'bose-ultra': { enabled: false, volume: 60, latency: 20, pan: 0, eq: 'flat' },
      'hd600-dac': { enabled: false, volume: 70, latency: 0, pan: 0, eq: 'flat' },
      'sonos-beam': { enabled: true, volume: 26, latency: 40, pan: 0, eq: 'night' },
      'jabra-evolve': { enabled: false, volume: 70, latency: 0, pan: 0, eq: 'vocal' },
    },
  },
  {
    id: 'party',
    name: 'Party Mode',
    tag: '4 outputs · wide',
    blurb: 'Every speaker in the room, each balanced for where it sits.',
    hotkey: '⌘4',
    accent: '#d95f3b',
    master: 88,
    deviceState: {
      'airpods-max': { enabled: false, volume: 70, latency: 0, pan: 0, eq: 'flat' },
      'sony-xm5': { enabled: true, volume: 74, latency: 0, pan: -0.2, eq: 'bass' },
      'bose-ultra': { enabled: true, volume: 68, latency: 26, pan: 0.2, eq: 'bass' },
      'hd600-dac': { enabled: true, volume: 62, latency: 0, pan: 0, eq: 'vinyl' },
      'sonos-beam': { enabled: true, volume: 72, latency: 55, pan: 0, eq: 'cinema' },
      'jabra-evolve': { enabled: false, volume: 70, latency: 0, pan: 0, eq: 'vocal' },
    },
  },
  {
    id: 'split',
    name: 'Two-Player Splitscreen',
    tag: '2 headsets · L / R',
    blurb: 'One PC, two players: each headset gets its own side of the mix.',
    hotkey: '⌘5',
    accent: '#b08b52',
    master: 78,
    deviceState: {
      'airpods-max': { enabled: true, volume: 72, latency: 0, pan: -0.55, eq: 'gaming' },
      'sony-xm5': { enabled: false, volume: 70, latency: 0, pan: 0, eq: 'flat' },
      'bose-ultra': { enabled: true, volume: 72, latency: 14, pan: 0.55, eq: 'gaming' },
      'hd600-dac': { enabled: false, volume: 70, latency: 0, pan: 0, eq: 'flat' },
      'sonos-beam': { enabled: false, volume: 55, latency: 60, pan: 0, eq: 'flat' },
      'jabra-evolve': { enabled: false, volume: 70, latency: 0, pan: 0, eq: 'vocal' },
    },
  },
]

export const ACCENTS = [
  { id: 'signal', name: 'Signal', hex: '#e8a33d' },
  { id: 'ember', name: 'Ember', hex: '#d95f3b' },
  { id: 'moss', name: 'Moss', hex: '#8ea653' },
  { id: 'cobalt', name: 'Cobalt', hex: '#5b8ec9' },
  { id: 'brass', name: 'Brass', hex: '#b08b52' },
]

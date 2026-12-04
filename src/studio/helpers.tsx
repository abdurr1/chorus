import { Bluetooth, Cable, MonitorSpeaker, Usb } from 'lucide-react'
import type { DeviceKind } from '../lib/types'

export const deviceColor = (kind: DeviceKind) =>
  kind === 'bluetooth'
    ? 'var(--accent)'
    : kind === 'usb'
      ? '#22d3ee'
      : kind === 'hdmi'
        ? '#34d399'
        : '#f59e0b'

export const KindIcon = ({ kind, size = 14 }: { kind: DeviceKind; size?: number }) => {
  if (kind === 'bluetooth') return <Bluetooth size={size} />
  if (kind === 'usb') return <Usb size={size} />
  if (kind === 'hdmi') return <MonitorSpeaker size={size} />
  return <Cable size={size} />
}

export const kindLabel = (kind: DeviceKind) =>
  kind === 'bluetooth' ? 'Bluetooth' : kind === 'usb' ? 'USB' : kind === 'hdmi' ? 'HDMI' : 'Analog'

export const panLabel = (pan: number) => {
  if (Math.abs(pan) < 0.05) return 'C'
  const amount = Math.round(Math.abs(pan) * 100)
  return `${pan < 0 ? 'L' : 'R'}${amount}`
}

export const signed = (value: number, digits = 0) =>
  `${value > 0 ? '+' : ''}${value.toFixed(digits)}`

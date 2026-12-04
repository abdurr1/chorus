import { useEffect, useState } from 'react'
import { Headphones, Plus, Radar, Search, Trash2, Volume2 } from 'lucide-react'
import { Btn, EqCurve, Slider, Toggle, cn, notify } from '../components/ui'
import { engine, devicesFromOutputs, pickRealSinks } from '../lib/audio'
import { bootEngine } from '../lib/boot'
import { store, useChorus } from '../lib/store'
import type { DeviceKind } from '../lib/types'
import { KindIcon, deviceColor, kindLabel, panLabel, signed } from './helpers'

const DISCOVERABLE: Array<{ name: string; detail: string; kind: DeviceKind }> = [
  { name: 'Sony WF-1000XM5', detail: 'Bluetooth 5.3 · earbuds', kind: 'bluetooth' },
  { name: 'JBL Flip 6', detail: 'Bluetooth 5.1 · portable', kind: 'bluetooth' },
  { name: 'Focusrite Scarlett 2i2', detail: 'USB interface · 2 out', kind: 'usb' },
  { name: 'Sonos Roam', detail: 'Wi-Fi / Bluetooth · kitchen', kind: 'bluetooth' },
  { name: 'Studio monitors', detail: '3.5 mm · desk', kind: 'aux' },
]

export default function DevicesPanel() {
  const state = useChorus()
  const [pinged, setPinged] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [calibrating, setCalibrating] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!pinged) return
    const id = setTimeout(() => setPinged(null), 1200)
    return () => clearTimeout(id)
  }, [pinged])

  const ping = async (id: string, name: string, enabled: boolean) => {
    if (!enabled) {
      notify(`${name} is bypassed — enable it to send a test chirp`, 'warn')
      return
    }
    setPinged(id)
    await bootEngine()
    const ok = engine.testTone(id)
    notify(ok ? `Test chirp sent to ${name}` : `${name} is not routed yet — try again in a moment`, ok ? 'ok' : 'warn')
  }

  const calibrate = async (id: string, name: string) => {
    setCalibrating(id)
    try {
      await bootEngine()
      const measured = await engine.calibrate(id)
      if (measured === null) {
        notify('Could not hear the click — allow microphone access and keep the room quiet', 'warn')
        return
      }
      store.updateDevice(id, { latency: measured })
      notify(`${name} measured at ${measured} ms offset`, 'ok')
    } finally {
      setCalibrating(null)
    }
  }

  const discover = async () => {
    setScanning(true)
    try {
      await bootEngine()
      const outputs = await engine.discoverSinks()
      if (outputs.length > 0) {
        store.setDevices(devicesFromOutputs(outputs))
        engine.realSinks = pickRealSinks(store.get().devices, outputs)
        notify(`Scan complete · ${outputs.length} output${outputs.length === 1 ? '' : 's'} found`, 'ok')
      } else {
        notify('No audio outputs detected', 'warn')
      }
    } catch {
      notify('Scan failed', 'warn')
    } finally {
      setScanning(false)
    }
  }

  const available = DISCOVERABLE.filter(
    (candidate) =>
      !state.devices.some((d) => d.name === candidate.name) &&
      candidate.name.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <div className="space-y-4">
      <div className="panel overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
          <div>
            <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
              <Headphones size={12} className="accent-text" /> Outputs
            </div>
            <p className="mt-1 text-[11.5px] text-white/35">
              {state.devices.filter((d) => d.enabled).length} enabled of {state.devices.length} · routing
              happens above the driver layer
            </p>
          </div>
          <Btn size="sm" variant="outline" onClick={discover} icon={<Radar size={12} className={scanning ? 'animate-spin' : ''} />}>
            {scanning ? 'Scanning…' : 'Rescan'}
          </Btn>
        </div>

        <div className="divide-y divide-white/[0.05]">
          {state.devices.map((device, index) => {
            const color = deviceColor(device.kind)
            const health = engine.health()[device.id]
            const status = !device.enabled
              ? 'idle'
              : !device.real
                ? 'demo'
                : health?.connected
                  ? 'routed'
                  : 'silent'
            const statusTone =
              status === 'routed'
                ? 'text-emerald-400'
                : status === 'silent'
                  ? 'text-rose-400'
                  : status === 'demo'
                    ? 'text-amber-300/80'
                    : 'text-white/25'
            return (
              <div
                key={device.id}
                className={cn(
                  'grid items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.02] md:grid-cols-[minmax(0,1.6fr)_110px_minmax(0,1fr)_minmax(0,0.9fr)_110px]',
                  pinged === device.id && 'bg-[var(--accent)]/[0.06]',
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={cn('grid size-9 shrink-0 place-items-center rounded-xl border transition-transform', pinged === device.id && 'scale-110')}
                    style={{ borderColor: `${color}40`, background: `${color}16`, color }}
                  >
                    <KindIcon kind={device.kind} size={15} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[12.5px] font-medium text-white/90">{device.name}</span>
                      <span className="hidden rounded border border-white/10 px-1.5 py-0.5 font-mono text-[8.5px]   text-white/30 sm:inline">
                        {String.fromCharCode(65 + index)}
                      </span>
                    </div>
                    <div className="truncate font-mono text-[9.5px]   text-white/30">
                      {device.detail} · {kindLabel(device.kind)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Toggle
                    small
                    on={device.enabled}
                    onChange={() => store.toggleDevice(device.id)}
                    label={`Enable ${device.name}`}
                  />
                  <span className={cn('flex items-center gap-1 text-[10px]', statusTone)}>
                    <span
                      className={cn(
                        'size-1.5 rounded-full',
                        status === 'routed'
                          ? 'bg-emerald-400'
                          : status === 'silent'
                            ? 'bg-rose-400'
                            : status === 'demo'
                              ? 'bg-amber-300'
                              : 'bg-white/30',
                      )}
                    />
                    {status}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Volume2 size={11} className="shrink-0 text-white/25" />
                  <Slider
                    value={device.volume}
                    onChange={(v) => store.updateDevice(device.id, { volume: v })}
                    ariaLabel={`${device.name} volume`}
                  />
                  <span className="w-6 text-right font-mono text-[10px] text-white/45">{device.volume}</span>
                </div>

                <div className="flex items-center gap-2">
                  <EqCurve
                    gains={device.eq}
                    height={22}
                    filled={false}
                    stroke={device.eqOn ? color : 'rgba(255,255,255,0.18)'}
                  />
                  <span className="shrink-0 font-mono text-[9px] text-white/30">{panLabel(device.pan)}</span>
                </div>

                <div className="flex items-center justify-end gap-1.5">
                  <button
                    onClick={() => void calibrate(device.id, device.name)}
                    disabled={!device.enabled || calibrating !== null}
                    title="Measure this output's real latency with the microphone"
                    className="rounded-lg border border-white/10 px-2 py-1 text-[10px] text-white/45 transition-colors hover:border-white/25 hover:text-white disabled:opacity-35"
                  >
                    {calibrating === device.id ? 'Measuring…' : 'Calibrate'}
                  </button>
                  <button
                    onClick={() => void ping(device.id, device.name, device.enabled)}
                    className="rounded-lg border border-white/10 px-2 py-1 text-[10px] text-white/45 transition-colors hover:border-white/25 hover:text-white"
                  >
                    Chirp
                  </button>
                  <button
                    onClick={() => {
                      store.removeDevice(device.id)
                      notify(`${device.name} removed from the graph`, 'info')
                    }}
                    className="rounded-lg border border-white/10 p-1.5 text-white/25 transition-colors hover:border-rose-400/40 hover:text-rose-400"
                    title="Remove device"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <div className="panel rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
                <Plus size={12} className="accent-text" /> Discovered
              </div>
              <p className="mt-1 text-[11.5px] text-white/35">Sinks the system reports but the session is not using.</p>
            </div>
            <label className="flex h-8 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5">
              <Search size={12} className="text-white/30" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter"
                className="w-24 bg-transparent text-[11.5px] text-white/80 outline-none placeholder:text-white/25"
              />
            </label>
          </div>
          <div className="mt-3 space-y-2">
            {available.length === 0 && (
              <div className="rounded-xl border border-dashed border-white/10 px-3 py-8 text-center text-[11.5px] text-white/30">
                Every discovered sink is already in the session.
              </div>
            )}
            {available.map((candidate) => (
              <div
                key={candidate.name}
                className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.022] px-3 py-2.5"
              >
                <div className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-white/40">
                  <KindIcon kind={candidate.kind} size={13} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] text-white/85">{candidate.name}</div>
                  <div className="font-mono text-[9px]   text-white/30">{candidate.detail}</div>
                </div>
                <Btn
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    store.addDevice(candidate.kind, candidate.name, candidate.detail)
                    notify(`${candidate.name} added to the graph`, 'ok')
                  }}
                  icon={<Plus size={11} />}
                >
                  Add
                </Btn>
              </div>
            ))}
          </div>
        </div>

        <div className="panel rounded-2xl p-4">
          <div className="text-[10.5px] font-semibold   text-white/40">Per-device state</div>
          <div className="mt-3 space-y-2">
            {state.devices.map((device) => (
              <div key={device.id} className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <span className="truncate text-[11.5px] text-white/60">{device.name}</span>
                <div className="flex shrink-0 items-center gap-2 font-mono text-[9.5px] text-white/35">
                  <span>{signed(device.latency)} ms</span>
                  <span className="text-white/15">|</span>
                  <span>{panLabel(device.pan)}</span>
                  <span className="text-white/15">|</span>
                  <span>{device.eqOn ? 'EQ' : 'flat'}</span>
                  {device.battery !== null && (
                    <>
                      <span className="text-white/15">|</span>
                      <span>{device.battery}%</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10.5px] leading-relaxed text-white/30">
            Chirp plays a 0.5 s confirmation tone through that output so you can identify which pair is
            which without unplugging anything.
          </p>
        </div>
      </div>
    </div>
  )
}

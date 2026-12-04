import { useEffect, useState } from 'react'
import {
  ArrowLeftRight,
  Check,
  Laptop,
  Loader2,
  Monitor,
  Network,
  RefreshCw,
  Radar,
  ShieldCheck,
  Wifi,
} from 'lucide-react'
import { Badge, Btn, Field, Slider, Toggle, cn, notify } from '../components/ui'
import { store, useChorus } from '../lib/store'

export default function BridgePanel() {
  const state = useChorus()
  const bridge = state.bridge
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!bridge.scanning) {
      setProgress(0)
      return
    }
    const id = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(id)
          store.setBridge({ scanning: false, peer: 'ABDUR-LAPTOP', pin: String(Math.floor(1000 + Math.random() * 8999)) })
          notify('ABDUR-LAPTOP found on this network', 'ok')
          return 100
        }
        return p + 6
      })
    }, 90)
    return () => clearInterval(id)
  }, [bridge.scanning])

  const join = () => {
    store.setBridge({ joined: true, enabled: true })
    if (bridge.mode === 'split') {
      const devices = store.get().devices.filter((d) => d.enabled)
      if (devices.length >= 2) {
        store.updateDevice(devices[0].id, { pan: -0.7 })
        store.updateDevice(devices[1].id, { pan: 0.7 })
      }
    }
    notify(`Bridge joined · PIN ${bridge.pin} accepted`, 'ok')
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <div className="panel rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-semibold   text-white/40">
                <Network size={12} className="accent-text" /> Local bridge
                <span className="rounded border border-amber-400/30 bg-amber-400/[0.08] px-1.5 py-0.5 font-mono text-[8.5px] text-amber-200/85">
                  preview
                </span>
              </div>
              <p className="mt-1 text-[11.5px] text-white/35">
                The pairing flow below is a simulation: no peer transport is wired yet, so nothing is
                streamed between machines.
              </p>
            </div>
            <Badge dot={bridge.joined} className={bridge.joined ? '!border-emerald-400/25 !text-emerald-300' : undefined}>
              {bridge.joined ? 'connected' : 'idle'}
            </Badge>
          </div>

          {/* peer diagram */}
          <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/[0.06] bg-black/30 p-5">
            <div className="relative flex items-center justify-between gap-3">
              <div className="flex-1 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
                <Monitor size={16} className="mx-auto accent-text" />
                <div className="mt-2 text-[11px] font-medium text-white/80">This machine</div>
                <div className="font-mono text-[9px]   text-white/30">48 kHz</div>
              </div>
              <div className="flex w-24 shrink-0 flex-col items-center gap-1">
                <div className="relative flex w-full items-center">
                  <div className={cn('h-px flex-1 bg-gradient-to-r from-transparent to-[var(--accent)]', !bridge.joined && 'opacity-30')} />
                  <div
                    className={cn(
                      'grid size-8 place-items-center rounded-full border',
                      bridge.joined
                        ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                        : 'border-white/15 bg-white/[0.04] text-white/40',
                    )}
                  >
                    {bridge.scanning ? <Loader2 size={14} className="animate-spin" /> : <ArrowLeftRight size={13} />}
                  </div>
                  <div className={cn('h-px flex-1 bg-[var(--accent)]', !bridge.joined && 'opacity-30')} />
                </div>
                <span className="font-mono text-[8.5px]   text-white/30">
                  {bridge.joined ? '12 ms' : 'unpaired'}
                </span>
              </div>
              <div
                className={cn(
                  'flex-1 rounded-xl border p-3 text-center transition-all',
                  bridge.joined ? 'border-white/15 bg-white/[0.05]' : 'border-dashed border-white/10 bg-white/[0.015]',
                )}
              >
                                        <Laptop size={16} className={cn('mx-auto', bridge.joined ? 'accent-text' : 'text-white/25')} />
                <div className={cn('mt-2 text-[11px] font-medium', bridge.joined ? 'text-white/80' : 'text-white/35')}>
                  {bridge.scanning ? 'searching…' : bridge.joined ? bridge.peer : 'no peer'}
                </div>
                <div className="font-mono text-[9px]   text-white/30">
                  {bridge.joined ? 'paired' : 'LAN only'}
                </div>
              </div>
            </div>

            {bridge.scanning && (
              <div className="relative mt-4">
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                                      <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${progress}%` }} />
                </div>
                <div className="mt-2 flex items-center gap-2 font-mono text-[9.5px] text-white/35">
                  <Radar size={11} className="animate-pulse" /> probing 192.168.0.0/24 for Chorus peers…
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Btn
              variant="outline"
              onClick={() => {
                if (bridge.scanning) return
                store.setBridge({ scanning: true, joined: false })
              }}
              icon={<RefreshCw size={13} className={bridge.scanning ? 'animate-spin' : undefined} />}
            >
              {bridge.scanning ? 'Scanning…' : 'Scan network'}
            </Btn>
            {bridge.joined ? (
              <Btn
                variant="outline"
                onClick={() => {
                  store.setBridge({ joined: false, enabled: false })
                  notify('Bridge disconnected', 'info')
                }}
              >
                Disconnect
              </Btn>
            ) : (
              <Btn onClick={join} icon={<Wifi size={13} />} disabled={bridge.scanning}>
                Join with PIN {bridge.pin}
              </Btn>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              ['12 ms', 'bridge latency'],
              ['2', 'channels'],
              ['0', 'cables'],
            ].map(([value, label]) => (
              <div key={label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-center">
                <div className="font-mono text-[15px] text-white">{value}</div>
                <div className="text-[9px]   text-white/30">{label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="panel rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
                <ArrowLeftRight size={12} className="accent-text" /> Mix mode
              </div>
              <Toggle
                small
                on={bridge.enabled}
                onChange={(v) => store.setBridge({ enabled: v, joined: v ? bridge.joined : bridge.joined })}
                label="Bridge output"
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                { id: 'stereo', title: 'Stereo blend', copy: 'Both machines in both ears' },
                { id: 'split', title: 'Ear split', copy: 'This PC left · peer right' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => {
                    store.setBridge({ mode: mode.id as 'stereo' | 'split' })
                    if (mode.id === 'split') {
                      const devices = store.get().devices.filter((d) => d.enabled)
                      if (devices.length >= 2) {
                        store.updateDevice(devices[0].id, { pan: -0.7 })
                        store.updateDevice(devices[1].id, { pan: 0.7 })
                        notify('Ear split armed on the first two outputs', 'ok')
                      } else {
                        notify('Enable two outputs for a true ear split', 'warn')
                      }
                    }
                  }}
                  className={cn(
                    'rounded-xl border p-3 text-left transition-all',
                    bridge.mode === mode.id
                      ? 'border-[var(--accent)]/45 bg-[var(--accent)]/10'
                      : 'border-white/[0.07] bg-white/[0.02] hover:border-white/15',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-medium text-white/85">{mode.title}</span>
                    {bridge.mode === mode.id && <Check size={11} className="accent-text" />}
                  </div>
                  <div className="mt-0.5 text-[9.5px] text-white/30">{mode.copy}</div>
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-3">
              <Field label="This machine" value={bridge.localVolume} unit="%">
                <Slider
                  value={bridge.localVolume}
                  onChange={(v) => store.setBridge({ localVolume: v })}
                  ariaLabel="Local bridge volume"
                />
              </Field>
              <Field label="Remote machine" value={bridge.remoteVolume} unit="%">
                <Slider
                  value={bridge.remoteVolume}
                  onChange={(v) => store.setBridge({ remoteVolume: v })}
                  ariaLabel="Remote bridge volume"
                />
              </Field>
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2 text-[10px] text-white/30">
              <ShieldCheck size={11} /> Encrypted link · no cloud relay · 4-digit PIN
            </div>
          </div>

          <div className="panel rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10.5px] font-semibold   text-white/40">Send other apps through Chorus</div>
              <button
                onClick={() => {
                  void navigator.clipboard
                    .writeText(
                      [
                        '1. Install a loopback device (VB-CABLE or VoiceMeeter) and reboot.',
                        '2. Windows Sound settings → set CABLE Input as the default playback device.',
                        '3. In Chorus → Sources, arm System and pick the cable as its input.',
                        '4. Route that source to the outputs you want; Chorus plays them all at once.',
                      ].join('\n'),
                    )
                    .then(() => notify('Setup steps copied', 'ok'))
                    .catch(() => notify('Clipboard is blocked in this window', 'warn'))
                }}
                className="rounded-lg border border-white/10 px-2 py-1 text-[10px] text-white/45 transition-colors hover:border-white/25 hover:text-white"
              >
                Copy steps
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-white/35">
              Chorus routes the audio it plays. To pull in Spotify, a game or Discord you need one
              system-level loopback device; these four steps are the whole setup.
            </p>
            <ol className="mt-2.5 space-y-1.5 text-[11px] text-white/45">
              {[
                'Install VB-CABLE (or VoiceMeeter) and reboot.',
                'Set “CABLE Input” as the Windows default playback device.',
                'Arm System in Chorus and choose the cable as its capture source.',
                'Route it to every output — all of them play at once.',
              ].map((line, index) => (
                <li key={line} className="flex gap-2">
                  <span className="font-mono text-[10px] text-white/25">{index + 1}</span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="panel rounded-2xl p-4">
            <div className="text-[10.5px] font-semibold   text-white/40">Same-network checklist</div>
            <ul className="mt-2.5 space-y-2">
              {[
                ['Both machines on the same Wi-Fi or LAN', bridge.joined],
                ['Chorus running with the bridge enabled', bridge.enabled],
                ['A codec-friendly port (UDP 4777) allowed', bridge.joined],
              ].map(([label, ok]) => (
                <li key={label as string} className="flex items-center gap-2 text-[11.5px] text-white/45">
                  <span className={cn('grid size-4 place-items-center rounded-full', ok ? 'bg-emerald-400/15 text-emerald-400' : 'bg-white/[0.05] text-white/25')}>
                    <Check size={9} strokeWidth={3} />
                  </span>
                  {label as string}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

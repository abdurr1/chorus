import { useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Check,
  ClipboardCopy,
  Cpu,
  Gauge,
  Keyboard,
  Mic,
  Palette,
  Play,
  RotateCcw,
  Square,
  Volume2,
  Waves,
} from 'lucide-react'
import { Btn, Toggle, cn, notify } from '../components/ui'
import { ACCENTS, PROFILE_PRESETS } from '../lib/presets'
import { engine } from '../lib/audio'
import { bootEngine } from '../lib/boot'
import { store, useChorus } from '../lib/store'

const SHORTCUTS = [
  ['⌘ / Ctrl + 1', 'Movie Night'],
  ['⌘ / Ctrl + 2', 'Late-Night Gaming'],
  ['⌘ / Ctrl + 3', 'Focus Work'],
  ['⌘ / Ctrl + 4', 'Party Mode'],
  ['⌘ / Ctrl + 5', 'Two-Player Splitscreen'],
]

export default function SettingsPanel() {
  const state = useChorus()
  const [confirmReset, setConfirmReset] = useState(false)
  const [recording, setRecording] = useState(false)
  const health = engine.health()

  const toggleRecording = async () => {
    if (!recording) {
      await bootEngine()
      const started = await engine.startRecording()
      if (!started) {
        notify('Could not start recording — the engine is not ready yet', 'warn')
        return
      }
      if (!store.get().transport) store.setTransport(true)
      setRecording(true)
      notify('Recording the master mix to disk', 'ok')
      return
    }
    const blob = await engine.stopRecording()
    setRecording(false)
    if (!blob) {
      notify('The recording came back empty', 'warn')
      return
    }
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `chorus-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.webm`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
    notify('Recording saved', 'ok')
  }

  const copyReport = async () => {
    const lines = [
      `Chorus diagnostics · ${new Date().toISOString()}`,
      `shell: ${window.chorus?.isDesktop ? 'desktop' : 'browser'}`,
      `sample rate: ${Math.round(engine.sampleRate())} Hz`,
      `graphs: ${engine.channelCount()} · demo mode: ${state.demoMode}`,
      `page: ${state.page} · view: ${state.view} · transport: ${state.transport}`,
    ]
    for (const device of state.devices) {
      const h = health[device.id]
      lines.push(
        `- ${device.name} | enabled=${device.enabled} real=${device.real} ` +
          `status=${h?.connected ? 'routed' : device.real ? 'silent' : 'demo'} ` +
          `ctx=${h?.state ?? 'none'} engine=${h?.latency ?? 0}ms offset=${device.latency}ms`,
      )
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      notify('Diagnostics copied to the clipboard', 'ok')
    } catch {
      notify('Clipboard is blocked; the report was not copied', 'warn')
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="panel rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
          <Palette size={12} className="accent-text" /> Appearance
        </div>
        <div className="mt-4">
          <div className="mb-2 text-[11.5px] text-white/50">Accent</div>
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((accent) => (
              <button
                key={accent.id}
                onClick={() => store.setAccent(accent.hex)}
                className={cn(
                  'flex items-center gap-2 rounded-xl border px-3 py-2 text-[11.5px] transition-all',
                  state.accent === accent.hex
                    ? 'border-white/25 bg-white/[0.06] text-white'
                    : 'border-white/[0.07] bg-white/[0.02] text-white/50 hover:border-white/15',
                )}
              >
                <span
                  className="size-4 rounded-full"
                  style={{ background: accent.hex }}
                />
                {accent.name}
                {state.accent === accent.hex && <Check size={11} />}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.022] px-3 py-2.5">
            <div>
              <div className="text-[11.5px] text-white/80">Reduce motion</div>
              <div className="text-[10px] text-white/30">Disable floats, pulses and long transitions</div>
            </div>
            <Toggle small on={state.reducedMotion} onChange={(v) => store.setReducedMotion(v)} label="Reduce motion" />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.022] px-3 py-2.5">
            <div>
              <div className="text-[11.5px] text-white/80">Confirm before destructive actions</div>
              <div className="text-[10px] text-white/30">Removing devices and resetting data</div>
            </div>
            <Toggle small on onChange={() => notify('Removal always asks for confirmation in this build', 'info')} label="Confirm destructive" />
          </div>
        </div>
      </div>

      <div className="panel rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
          <Cpu size={12} className="accent-text" /> Engine
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[
            ['Sample rate', `${Math.round(engine.sampleRate())} Hz`],
            ['Graphs', `${engine.channelCount()}`],
            ['Outputs live', `${state.devices.filter((d) => d.enabled).length}`],
            ['Processing', 'Web Audio'],
            ['Max outputs', '8'],
            ['Latency range', '0–250 ms'],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <div className="text-[9px]   text-white/30">{label}</div>
              <div className="mt-0.5 font-mono text-[12px] text-white/80">{value}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[10.5px] text-white/35">
          <Gauge size={12} /> Each output gets its own AudioContext, EQ chain and delay line.
        </div>
        <div className="mt-2 flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[10.5px] text-white/35">
          <Waves size={12} /> Pitch engine: granular overlap-add, 85 ms grains, ring modulator.
        </div>
        <div className="mt-2 flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[10.5px] text-white/35">
          <Volume2 size={12} /> Session audio is synthesized locally; nothing is uploaded.
        </div>
      </div>

      <div className="panel rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
          <Keyboard size={12} className="accent-text" /> Shortcuts
        </div>
        <div className="mt-3 divide-y divide-white/[0.05]">
          {SHORTCUTS.map(([combo, action]) => (
            <div key={combo} className="flex items-center justify-between py-2">
              <span className="text-[11.5px] text-white/55">{action}</span>
              <kbd className="rounded border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-white/60">
                {combo}
              </kbd>
            </div>
          ))}
          <div className="flex items-center justify-between py-2">
            <span className="text-[11.5px] text-white/55">Zero / reset a band</span>
            <kbd className="rounded border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-white/60">
              double-click
            </kbd>
          </div>
        </div>
        <div className="mt-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[10.5px] text-white/30">
          Profiles also respond to ⌘/Ctrl + the digit shown on each card.
        </div>
      </div>

      <div className="panel rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
          <AlertTriangle size={12} className="text-amber-400" /> Session data
        </div>
        <p className="mt-3 text-[11.5px] leading-relaxed text-white/40">
          Device settings, EQ curves and the active profile are stored in this browser. Resetting
          restores the factory room and clears captured snapshots.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {confirmReset ? (
            <>
              <Btn
                size="sm"
                onClick={() => {
                  store.reset()
                  localStorage.removeItem('chorus.snapshots.v1')
                  setConfirmReset(false)
                  notify('Session reset to factory defaults', 'ok')
                }}
                icon={<RotateCcw size={12} />}
              >
                Yes, reset everything
              </Btn>
              <Btn size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
                Cancel
              </Btn>
            </>
          ) : (
            <Btn size="sm" variant="outline" onClick={() => setConfirmReset(true)} icon={<RotateCcw size={12} />}>
              Reset to factory
            </Btn>
          )}
          <span className="text-[10.5px] text-white/25">
            {PROFILE_PRESETS.length} built-in scenes · {state.devices.length} devices configured
          </span>
        </div>
        <div className="mt-4 border-t border-white/[0.06] pt-3">
          <Btn
            size="sm"
            variant="outline"
            onClick={() => {
              store.setOnboarded(false)
              notify('Audio check reopened', 'info')
            }}
            icon={<Mic size={12} />}
          >
            Run the audio check again
          </Btn>
        </div>
      </div>

      <div className="panel rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
          <Play size={12} className="accent-text" /> Session recording
        </div>
        <p className="mt-3 text-[11.5px] leading-relaxed text-white/40">
          Records the master mix of the first enabled output — after EQ, pan and the voice changer —
          and saves a .webm file. Nothing leaves this machine.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <Btn
            size="sm"
            variant={recording ? 'primary' : 'outline'}
            onClick={() => void toggleRecording()}
            icon={recording ? <Square size={11} /> : <Play size={11} />}
          >
            {recording ? 'Stop and save' : 'Start recording'}
          </Btn>
          <span className="text-[10.5px] text-white/25">
            {recording ? 'capturing the master bus…' : 'MediaRecorder · opus'}
          </span>
        </div>
      </div>

      <div className="panel rounded-2xl p-4 sm:p-5 xl:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
            <Activity size={12} className="accent-text" /> Diagnostics
          </div>
          <Btn size="sm" variant="ghost" onClick={() => void copyReport()} icon={<ClipboardCopy size={11} />}>
            Copy report
          </Btn>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[11px]">
            <thead className="text-[9.5px] text-white/30">
              <tr>
                <th className="py-1.5 font-medium">Output</th>
                <th className="py-1.5 font-medium">State</th>
                <th className="py-1.5 font-medium">Context</th>
                <th className="py-1.5 text-right font-medium">Engine</th>
                <th className="py-1.5 text-right font-medium">Offset</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {state.devices.map((device) => {
                const h = health[device.id]
                const status = h?.connected ? 'routed' : device.real ? 'silent' : 'demo'
                return (
                  <tr key={device.id}>
                    <td className="max-w-[220px] truncate py-1.5 text-white/70">{device.name}</td>
                    <td
                      className={cn(
                        'py-1.5 font-mono text-[10px]',
                        status === 'routed'
                          ? 'text-emerald-400'
                          : status === 'silent'
                            ? 'text-rose-400'
                            : 'text-amber-300/80',
                      )}
                    >
                      {status}
                    </td>
                    <td className="py-1.5 font-mono text-[10px] text-white/40">{h?.state ?? 'none'}</td>
                    <td className="py-1.5 text-right font-mono text-[10px] text-white/40">
                      {h ? `${h.latency} ms` : '—'}
                    </td>
                    <td className="py-1.5 text-right font-mono text-[10px] text-white/40">
                      {device.latency} ms
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] text-white/25">
          Engine latency is what the audio clock reports; offset is the per-output alignment you set.
          No telemetry is sent anywhere.
        </p>
      </div>
    </div>
  )
}

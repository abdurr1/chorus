import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  AudioLines,
  BadgeCheck,
  Bluetooth,
  Cable,
  Command,
  Cpu,
  Gauge,
  Headphones,
  LayoutDashboard,
  Mic2,
  Monitor,
  Network,
  Pause,
  Play,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
  Search,
  Keyboard,
  X,
} from 'lucide-react'
import { Btn, cn, notify } from '../components/ui'
import { store, useChorus, activeDevices, maxLatency } from '../lib/store'
import { PROFILE_PRESETS } from '../lib/presets'
import { engine } from '../lib/audio'
import { bootEngine, refreshDevices } from '../lib/boot'
import MixerView from './MixerView'
import EQPanel from './EQPanel'
import VoicePanel from './VoicePanel'
import ProfilesPanel from './ProfilesPanel'
import BridgePanel from './BridgePanel'
import DevicesPanel from './DevicesPanel'
import SettingsPanel from './SettingsPanel'
import RunCheck from './RunCheck'
import type { ViewId } from '../lib/types'

const NAV: Array<{ id: ViewId; label: string; icon: typeof LayoutDashboard; group: string }> = [
  { id: 'mixer', label: 'Mixer', icon: LayoutDashboard, group: 'Session' },
  { id: 'eq', label: 'Equalizer', icon: SlidersHorizontal, group: 'Session' },
  { id: 'voice', label: 'Voice', icon: Mic2, group: 'Session' },
  { id: 'profiles', label: 'Profiles', icon: Sparkles, group: 'Session' },
  { id: 'bridge', label: 'Bridge', icon: Network, group: 'Session' },
  { id: 'devices', label: 'Devices', icon: Headphones, group: 'System' },
  { id: 'settings', label: 'Settings', icon: Settings2, group: 'System' },
]

const TITLES: Record<ViewId, { title: string; sub: string }> = {
  mixer: { title: 'Mixer', sub: 'Route sources, balance outputs, keep everyone in sync.' },
  eq: { title: 'Equalizer', sub: 'A separate 10-band curve for every output device.' },
  voice: { title: 'Voice', sub: 'Shape the microphone before it reaches any app.' },
  profiles: { title: 'Profiles', sub: 'Recall the whole room with a single click or hotkey.' },
  bridge: { title: 'Bridge', sub: 'Blend a second computer into the same headphones.' },
  devices: { title: 'Devices', sub: 'Every sink the operating system can address.' },
  settings: { title: 'Settings', sub: 'Engine details, appearance and reset.' },
}

/** Keeps Tab inside an open dialog instead of wandering into the page behind it. */
function trapFocus(e: React.KeyboardEvent<HTMLElement>) {
  if (e.key !== 'Tab') return
  const nodes = Array.from(
    e.currentTarget.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((node) => node.offsetParent !== null)
  if (!nodes.length) return
  const first = nodes[0]
  const last = nodes[nodes.length - 1]
  if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  } else if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  }
}

export default function Studio() {
  const state = useChorus()
  const [uploading, setUploading] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [paletteQuery, setPaletteQuery] = useState('')
  const paletteInputRef = useRef<HTMLInputElement>(null)
  const outputs = activeDevices(state)
  const latency = maxLatency(state)

  const transport = () => {
    const next = !state.transport
    store.setTransport(next)
    if (next) void bootEngine()
  }

  const armMic = () => {
    void bootEngine()
    store.toggleSource('mic')
  }

  const armSystem = () => {
    void bootEngine()
    store.toggleSource('system')
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      await bootEngine()
      await engine.loadFile(file)
      const sources = store.get().sources
      store.set({
        ...store.get(),
        transport: true,
        sources: { ...sources, file: { ...sources.file, active: true } },
      })
      notify(`${file.name} loaded · ${Math.round(file.size / 1024)} KB`, 'ok')
    } catch {
      notify('That file could not be decoded. Try WAV, MP3 or FLAC.', 'warn')
    } finally {
      setUploading(false)
    }
  }

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (e.key === '?' && !typing) {
        e.preventDefault()
        setShortcutsOpen((v) => !v)
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
        return
      }
      if (e.key === 'Escape') {
        setPaletteOpen(false)
        setShortcutsOpen(false)
        return
      }
      if (typing) return
      if (e.code === 'Space') {
        e.preventDefault()
        store.setTransport(!store.get().transport)
        if (!store.get().transport) void bootEngine()
        return
      }
      if (e.key.toLowerCase() === 'm') {
        store.toggleMute()
        return
      }
      const n = Number(e.key)
      if (n >= 1 && n <= 5 && PROFILE_PRESETS[n - 1]) {
        store.applyProfile(PROFILE_PRESETS[n - 1].id)
        notify(`${PROFILE_PRESETS[n - 1].name} recalled`, 'ok')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (paletteOpen) {
      setPaletteQuery('')
      setTimeout(() => paletteInputRef.current?.focus(), 30)
    }
  }, [paletteOpen])

  const commands = useMemo(() => {
    const list: { id: string; label: string; hint?: string; run: () => void }[] = []
    for (const n of NAV) {
      list.push({
        id: `view-${n.id}`,
        label: `Go to ${n.label}`,
        hint: n.group,
        run: () => store.setView(n.id),
      })
    }
    for (const p of PROFILE_PRESETS) {
      list.push({
        id: `profile-${p.id}`,
        label: `Recall ${p.name}`,
        hint: p.hotkey,
        run: () => {
          store.applyProfile(p.id)
          notify(`${p.name} recalled`, 'ok')
        },
      })
    }
    list.push({ id: 'play', label: state.transport ? 'Pause session' : 'Play session', run: () => store.setTransport(!state.transport) })
    list.push({ id: 'mute', label: state.muted ? 'Unmute all' : 'Mute all', run: () => store.toggleMute() })
    return list
  }, [state.transport, state.muted])

  const filteredCommands = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase()
    if (!q) return commands
    return commands.filter((c) => c.label.toLowerCase().includes(q))
  }, [commands, paletteQuery])

  const [paletteIndex, setPaletteIndex] = useState(0)
  useEffect(() => {
    setPaletteIndex(0)
  }, [paletteQuery])

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) void onFile(file)
  }

  const view = () => {
    switch (state.view) {
      case 'eq':
        return <EQPanel />
      case 'voice':
        return <VoicePanel />
      case 'profiles':
        return <ProfilesPanel />
      case 'bridge':
        return <BridgePanel />
      case 'devices':
        return <DevicesPanel />
      case 'settings':
        return <SettingsPanel />
      default:
        return <MixerView />
    }
  }

  const groups = ['Session', 'System']

  return (
          <div
      className="min-h-screen bg-transparent text-[#ece7dd]"
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
    >
      

      <div className="flex min-h-screen">
        {/* sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[228px] shrink-0 flex-col border-r border-white/10 glass-strong !rounded-none px-3 py-4 lg:flex">
          <button
            onClick={() => store.leaveStudio()}
            className="mb-6 flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-white/[0.04]"
          >
            <div className="grid size-9 place-items-center rounded-[3px] bg-[var(--accent)] text-[#17140f]">
              <AudioLines size={17} strokeWidth={2.6} />
            </div>
            <div>
              <div className="text-[14px] font-semibold leading-none tracking-tight">Chorus</div>
              <div className="mt-1 text-[9px]   text-white/30">Studio</div>
            </div>
          </button>

          {groups.map((group) => (
            <div key={group} className="mb-4">
              <div className="mb-1.5 px-3 text-[9.5px] font-semibold   text-white/25">
                {group}
              </div>
              <nav className="space-y-0.5">
                {NAV.filter((n) => n.group === group).map((item) => {
                  const Icon = item.icon
                  const active = state.view === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => store.setView(item.id)}
                      className={cn(
                        'group flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[12.5px] transition-all',
                        active
                          ? 'bg-white/[0.07] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                          : 'text-white/45 hover:bg-white/[0.035] hover:text-white/80',
                      )}
                    >
                      <Icon
                        size={15}
                        className={active ? 'accent-text' : 'text-white/35 group-hover:text-white/60'}
                      />
                      {item.label}
                      {item.id === 'voice' && state.voice.enabled && (
                        <span className="ml-auto size-1.5 rounded-full bg-emerald-400" />
                      )}
                    </button>
                  )
                })}
              </nav>
            </div>
          ))}

          <div className="mt-auto space-y-2">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
              <div className="flex items-center justify-between text-[10px]   text-white/30">
                Session
                <span className={cn('flex items-center gap-1', state.running ? 'text-emerald-400' : 'text-white/40')}>
                  <span className={cn('size-1.5 rounded-full', state.running ? 'bg-emerald-400' : 'bg-white/30')} />
                  {state.running ? 'live' : 'idle'}
                </span>
              </div>
              <div className="mt-2.5 flex items-end justify-between">
                <div>
                  <div className="font-mono text-[15px] leading-none">{outputs.length}</div>
                  <div className="mt-1 text-[9.5px] text-white/30">outputs</div>
                </div>
                <div>
                  <div className="font-mono text-[15px] leading-none">{(engine.sampleRate() / 1000).toFixed(0)}k</div>
                  <div className="mt-1 text-[9.5px] text-white/30">Hz</div>
                </div>
                <div>
                  <div className="font-mono text-[15px] leading-none">{latency}</div>
                  <div className="mt-1 text-[9.5px] text-white/30">ms max</div>
                </div>
              </div>
            </div>
            <button
              onClick={() => store.leaveStudio()}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[12px] text-white/40 transition-colors hover:bg-white/[0.04] hover:text-white/80"
            >
              <ArrowLeft size={14} /> Back to site
            </button>
          </div>
        </aside>

        {/* main */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 border-b border-white/[0.09] glass-strong !rounded-none">
            <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2 lg:hidden">
                <div className="grid size-8 place-items-center rounded-[3px] bg-[var(--accent)] text-[#17140f]">
                  <AudioLines size={15} />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-[15px] font-semibold tracking-tight">{TITLES[state.view].title}</h1>
                </div>
                <p className="hidden truncate text-[11.5px] text-white/35 sm:block">{TITLES[state.view].sub}</p>
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                <button
                  onClick={transport}
                  className={cn(
                    'flex h-8 items-center gap-2 rounded-lg border px-3 text-[12px] font-medium transition-all',
                    state.transport
                      ? 'border-white/15 bg-white/[0.08] text-white'
                      : 'border-white/10 bg-white/[0.03] text-white/55 hover:text-white',
                  )}
                >
                  {state.transport ? <Pause size={13} /> : <Play size={13} />}
                  <span className="hidden sm:inline">{state.transport ? 'Session audio' : 'Play session'}</span>
                </button>
                <button
                  onClick={armMic}
                  className={cn(
                    'flex h-8 items-center gap-2 rounded-lg border px-2.5 text-[12px] transition-all',
                    state.sources.mic.active
                      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                      : 'border-white/10 bg-white/[0.03] text-white/55 hover:text-white',
                  )}
                  title="Arm microphone"
                >
                  <Mic2 size={13} />
                  <span className="hidden md:inline">Mic</span>
                </button>
                <button
                  onClick={armSystem}
                  className={cn(
                    'flex h-8 items-center gap-2 rounded-lg border px-2.5 text-[12px] transition-all',
                    state.sources.system.active
                      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                      : 'border-white/10 bg-white/[0.03] text-white/55 hover:text-white',
                  )}
                  title="Capture tab or system audio"
                >
                  <Monitor size={13} />
                </button>
                <label
                  className={cn(
                    'flex h-8 cursor-pointer items-center gap-2 rounded-lg border px-2.5 text-[12px] transition-all',
                    state.sources.file.active
                      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                      : 'border-white/10 bg-white/[0.03] text-white/55 hover:text-white',
                  )}
                  title="Load a media file"
                >
                  <Cable size={13} />
                  <span className="hidden md:inline">{uploading ? 'Loading…' : 'File'}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => void onFile(e.target.files?.[0])}
                  />
                </label>

                <div className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />

                <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                  <button onClick={() => store.toggleMute()} title="Mute all">
                    {state.muted ? (
                      <VolumeX size={14} className="text-rose-400" />
                    ) : (
                      <Volume2 size={14} className="text-white/50" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={state.master}
                    onChange={(e) => store.setMaster(Number(e.target.value))}
                    className="h-3 w-16"
                    aria-label="Master volume"
                  />
                  <span className="w-6 text-right font-mono text-[10px] text-white/40">{state.master}</span>
                </div>

              </div>
            </div>

            {/* mobile nav */}
            <div className="no-scrollbar flex gap-1 overflow-x-auto border-t border-white/[0.05] px-3 py-1.5 lg:hidden">
              {NAV.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    onClick={() => store.setView(item.id)}
                    className={cn(
                      'flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px]',
                      state.view === item.id
                        ? 'bg-white/[0.08] text-white'
                        : 'text-white/45 hover:text-white/80',
                    )}
                  >
                    <Icon size={13} /> {item.label}
                  </button>
                )
              })}
            </div>
          </header>

          <main className="px-4 py-5 sm:px-6 sm:py-6">
            {state.demoMode && (
              <div className="mb-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-3.5 py-2.5 text-[11.5px] text-amber-100/85">
                <AlertTriangle size={13} className="shrink-0 text-amber-300" />
                <span className="min-w-0 flex-1">
                  Windows reported no real audio outputs, so these are demo devices and sound only
                  reaches the system default output.
                </span>
                <button
                  onClick={() => void refreshDevices(true)}
                  className="rounded-lg border border-amber-300/30 px-2 py-1 text-[10.5px] text-amber-100 transition-colors hover:bg-amber-300/10"
                >
                  Rescan outputs
                </button>
              </div>
            )}
            <div key={state.view} className="view-in">
              {view()}
            </div>
          </main>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.05] px-6 py-4 text-[10.5px] text-white/25">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <Cpu size={11} /> {engine.channelCount()} graphs
              </span>
              <span className="flex items-center gap-1.5">
                <Gauge size={11} /> {(0.06 * Math.max(1, outputs.length)).toFixed(2)}% CPU
              </span>
              <span className="flex items-center gap-1.5">
                <Bluetooth size={11} /> {outputs.filter((d) => d.kind === 'bluetooth').length} bluetooth
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <Command size={11} /> ⌘1–5 recalls profiles
              </span>
              <span className="flex items-center gap-1.5">
                <BadgeCheck size={11} /> Web Audio · {Math.round(engine.sampleRate())} Hz
              </span>
            </div>
          </footer>
        </div>
      </div>

      {/* command palette */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-start justify-center bg-black/55 p-4 pt-[12vh] backdrop-blur-md"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="pop-in glass-strong w-full max-w-lg overflow-hidden rounded-2xl liquid-trim"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => trapFocus(e)}
          >
            <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2.5">
              <Search size={14} className="text-white/40" />
              <input
                ref={paletteInputRef}
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    setPaletteIndex((i) => Math.min(filteredCommands.length - 1, i + 1))
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    setPaletteIndex((i) => Math.max(0, i - 1))
                  } else if (e.key === 'Enter') {
                    e.preventDefault()
                    const cmd = filteredCommands[paletteIndex]
                    if (cmd) {
                      cmd.run()
                      setPaletteOpen(false)
                    }
                  }
                }}
                placeholder="Search commands, views, profiles…"
                className="flex-1 bg-transparent text-[13px] text-white placeholder:text-white/30 outline-none"
              />
              <kbd className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[9px] text-white/30">esc</kbd>
            </div>
            <div className="max-h-72 overflow-auto py-1">
              {filteredCommands.length === 0 && (
                <div className="px-3 py-6 text-center text-[11.5px] text-white/30">No matching commands.</div>
              )}
              {filteredCommands.map((cmd, i) => (
                <button
                  key={cmd.id}
                  onClick={() => {
                    cmd.run()
                    setPaletteOpen(false)
                  }}
                  className={cn(
                    'flex w-full items-center justify-between px-3 py-2 text-left text-[12.5px] transition-colors',
                    i === paletteIndex ? 'bg-white/[0.08] text-white' : 'text-white/60 hover:bg-white/[0.04] hover:text-white',
                  )}
                >
                  <span>{cmd.label}</span>
                  {cmd.hint && <span className="font-mono text-[9.5px] text-white/30">{cmd.hint}</span>}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-white/10 px-3 py-1.5 text-[9.5px] text-white/25">
              <span>↑↓ navigate · ↵ run</span>
              <span>⌘K to toggle</span>
            </div>
          </div>
        </div>
      )}

      {/* shortcuts overlay */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-md"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="pop-in glass-strong w-full max-w-md rounded-2xl p-5 liquid-trim"
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => trapFocus(e)}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[13px] font-semibold">
                <Keyboard size={15} className="accent-text" /> Keyboard shortcuts
              </div>
              <button onClick={() => setShortcutsOpen(false)} className="text-white/40 hover:text-white">
                <X size={14} />
              </button>
            </div>
            <div className="space-y-1.5 text-[12px]">
              {[
                ['Space', 'Play / pause session audio'],
                ['M', 'Mute / unmute all'],
                ['1 – 5', 'Recall profile 1–5'],
                ['⌘K / Ctrl+K', 'Open command palette'],
                ['?', 'Toggle this help'],
                ['Esc', 'Close overlays'],
                ['Drag & drop', 'Load an audio file'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                  <span className="text-white/70">{v}</span>
                  <kbd className="rounded border border-white/10 bg-black/30 px-2 py-0.5 font-mono text-[10px] text-white/60">{k}</kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* first-run audio check */}
      {!state.onboarded && <RunCheck onClose={() => undefined} />}

      {/* drag-drop hint */}
      <div className="glass pointer-events-none fixed bottom-4 right-4 rounded-lg px-2.5 py-1.5 text-[10px] text-white/45">
        Drop audio anywhere · ⌘K commands · ? help
      </div>

    </div>
  )
}

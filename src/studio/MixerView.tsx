import {
  Activity,
  ArrowUpRight,
  Check,
  CircleDot,
  Headphones,
  Layers,
  Mic2,
  Pause,
  Play,
  Radio,
  SlidersHorizontal,
  Timer,
  Volume2,
  Waves,
} from 'lucide-react'
import {
  Btn,
  EqCurve,
  Field,
  Waveform,
  Knob,
  LevelMeter,
  Slider,
  Spectrum,
  Toggle,
  cn,
  notify,
} from '../components/ui'
import { PROFILE_PRESETS } from '../lib/presets'
import { activeDevices, maxLatency, store, useChorus } from '../lib/store'
import { engine } from '../lib/audio'
import type { Device, SourceId } from '../lib/types'
import { KindIcon, deviceColor, panLabel, signed } from './helpers'

function ProfileStrip() {
  const state = useChorus()
  return (
    <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {PROFILE_PRESETS.map((profile) => {
        const active = state.activeProfile === profile.id
        return (
          <button
            key={profile.id}
            onClick={() => {
              store.applyProfile(profile.id)
              notify(`${profile.name} recalled`, 'ok')
            }}
            className={cn(
              'group flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left lift',
              active
                ? 'border-white/20 bg-white/[0.075] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'border-white/[0.07] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.045]',
            )}
          >
            <span
              className="grid size-7 place-items-center rounded-lg border text-[10px] font-semibold"
              style={{
                borderColor: `${profile.accent}40`,
                background: `${profile.accent}18`,
                color: profile.accent,
              }}
            >
              {profile.hotkey.replace('⌘', '')}
            </span>
            <span>
              <span className="block text-[12px] font-medium leading-tight text-white/85">{profile.name}</span>
              <span className="block font-mono text-[9px]   text-white/30">{profile.tag}</span>
            </span>
            {active && <Check size={12} className="ml-1 accent-text" />}
          </button>
        )
      })}
    </div>
  )
}

function SourceRow({ id }: { id: SourceId }) {
  const state = useChorus()
  const source = state.sources[id]
  const icons = { demo: Waves, mic: Mic2, system: Radio, file: Layers }
  const Icon = icons[id]
  const armed = source.active

  return (
    <div
      className={cn(
        'rounded-xl border p-3 transition-colors',
        armed ? 'border-white/15 bg-white/[0.045]' : 'border-white/[0.06] bg-white/[0.018]',
      )}
    >
      <div className="flex items-center gap-2.5">
        <div
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-lg border',
            armed ? 'border-[var(--accent)]/35 bg-[var(--accent)]/10 accent-text' : 'border-white/10 bg-white/[0.03] text-white/35',
          )}
        >
          <Icon size={14} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[12.5px] font-medium text-white/85">{source.name}</span>
            {armed && <CircleDot size={9} className="shrink-0 text-emerald-400" />}
          </div>
          <div className="truncate text-[10.5px] text-white/30">{source.hint}</div>
        </div>
        <span className="font-mono text-[10px] text-white/40">{source.volume}</span>
        <Toggle small on={armed} onChange={() => store.toggleSource(id)} label={`Arm ${source.name}`} />
      </div>

      <div className="mt-2.5 flex items-center gap-3">
        <div className="flex-1">
          <Slider
            value={source.volume}
            onChange={(v) => store.setSourceLevel(id, v)}
            ariaLabel={`${source.name} level`}
          />
        </div>
        <div className="flex items-center gap-1">
          {state.devices
            .filter((d) => d.enabled)
            .map((device, index) => {
              const routed = source.routing[device.id] !== false
              return (
                <button
                  key={device.id}
                  onClick={() => store.toggleRoute(id, device.id)}
                  title={`${routed ? 'Mute' : 'Send'} ${source.name} → ${device.name}`}
                  className={cn(
                    'grid size-5 place-items-center rounded-[5px] border font-mono text-[9px] transition-all',
                    routed
                      ? 'border-[var(--accent)]/50 bg-[var(--accent)]/18 text-white'
                      : 'border-white/10 bg-transparent text-white/25 hover:text-white/60',
                  )}
                >
                  {String.fromCharCode(65 + index)}
                </button>
              )
            })}
        </div>
      </div>
    </div>
  )
}

function DeviceCard({ device, index }: { device: Device; index: number }) {
  const color = deviceColor(device.kind)
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl border p-4 lift liquid-trim',
        device.enabled
          ? 'border-white/[0.12] bg-white/[0.035] hover:border-white/20'
          : 'border-white/[0.05] bg-white/[0.012] opacity-70 hover:opacity-100',
      )}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-[0.18] blur-2xl transition-opacity group-hover:opacity-30"
        style={{ background: `radial-gradient(50% 100% at 50% 0%, ${color}, transparent)` }}
      />
      <div className="relative flex items-start gap-2.5">
        <div
          className="grid size-9 shrink-0 place-items-center rounded-xl border"
          style={{ borderColor: `${color}40`, background: `${color}16`, color }}
        >
          <KindIcon kind={device.kind} size={15} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[13px] font-medium text-white/90">{device.name}</span>
            {device.battery !== null && (
              <span className="font-mono text-[9px] text-white/30">{device.battery}%</span>
            )}
          </div>
          <div className="truncate font-mono text-[9.5px]   text-white/30">
            {device.detail}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Toggle small on={device.enabled} onChange={() => store.toggleDevice(device.id)} label={`Enable ${device.name}`} />
          <span className="font-mono text-[9px] text-white/25">{String.fromCharCode(65 + index)}</span>
        </div>
      </div>

      <div className="relative mt-3 flex items-center gap-2">
        <Volume2 size={12} className="shrink-0 text-white/30" />
        <div className="flex-1">
          <Slider
            value={device.volume}
            onChange={(v) => store.updateDevice(device.id, { volume: v })}
            ariaLabel={`${device.name} volume`}
          />
        </div>
        <span className="w-6 text-right font-mono text-[10.5px] text-white/60">{device.volume}</span>
      </div>

      <div className="relative mt-2.5 h-6">
        <LevelMeter deviceId={device.id} bars={18} className="h-6 w-full" />
        {!device.enabled && (
          <div className="absolute inset-0 grid place-items-center">
            <span className="rounded bg-black/60 px-2 py-0.5 font-mono text-[8.5px]   text-white/40">
              bypassed
            </span>
          </div>
        )}
      </div>

      <div className="relative mt-3 grid grid-cols-2 gap-3">
        <Field label="Latency" value={signed(device.latency)} unit=" ms">
          <Slider
            value={device.latency}
            max={250}
            onChange={(v) => store.updateDevice(device.id, { latency: v })}
            ariaLabel={`${device.name} latency offset`}
          />
        </Field>
        <Field label="Pan" value={panLabel(device.pan)}>
          <Slider
            value={device.pan * 100}
            min={-100}
            max={100}
            step={5}
            onChange={(v) => store.updateDevice(device.id, { pan: v / 100 })}
            ariaLabel={`${device.name} pan`}
          />
        </Field>
      </div>

      <div className="relative mt-2 flex items-center gap-2 border-t border-white/[0.06] pt-2.5">
        <EqCurve gains={device.eq} height={30} stroke={device.eqOn ? color : 'rgba(255,255,255,0.22)'} className="flex-1" />
        <button
          onClick={() => store.updateDevice(device.id, { eqOn: !device.eqOn })}
          className={cn(
            'rounded border px-1.5 py-0.5 font-mono text-[8.5px]   transition-colors',
            device.eqOn
              ? 'border-[var(--accent)]/40 bg-[var(--accent)]/15 text-white/85'
              : 'border-white/10 text-white/30 hover:text-white/60',
          )}
        >
          eq
        </button>
        <button
          onClick={() => store.setView('eq')}
          className="rounded border border-white/10 p-1 text-white/30 transition-colors hover:text-white"
          title="Open equalizer"
        >
          <ArrowUpRight size={11} />
        </button>
      </div>
    </div>
  )
}

function MasterPanel() {
  const state = useChorus()
  const outputs = activeDevices(state)

  return (
    <div className="panel flex h-full flex-col rounded-2xl p-4 liquid-trim">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
          <Activity size={12} className="accent-text" /> Master bus
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[9px] text-white/35">
            −3.2 dBFS
          </span>
          <span className="flex items-center gap-1 rounded border border-emerald-400/25 bg-emerald-400/[0.07] px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
            <span className="size-1 rounded-full bg-emerald-400" /> sync
          </span>
        </div>
      </div>

      <div className="relative mt-3 h-28 overflow-hidden rounded-xl border border-white/[0.06] bg-black/40 p-2">
        <Spectrum />
        <div className="pointer-events-none absolute inset-x-2 bottom-1 flex justify-between font-mono text-[8px] text-white/20">
          <span>40</span>
          <span>120</span>
          <span>500</span>
          <span>2k</span>
          <span>8k</span>
          <span>16k</span>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-white/[0.06] bg-black/30 p-2">
        <div className="mb-1 flex items-center justify-between text-[9px]   text-white/30">
          <span>Waveform</span>
          <span className="font-mono">{state.sources.file.active ? 'file' : 'demo'}</span>
        </div>
        <div className="h-12">
          <Waveform buffer={engine.fileBuffer() ?? engine.demoBuffer()} />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          onClick={() => store.setTransport(!state.transport)}
          className={cn(
            'grid size-11 shrink-0 place-items-center rounded-full border transition-all',
            state.transport
              ? 'border-white/25 bg-white text-black'
              : 'border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]',
          )}
        >
          {state.transport ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
        </button>
        <div className="flex-1">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-semibold   text-white/40">Master gain</span>
            <span className="font-mono text-[11px] text-white/70">{state.muted ? 'MUTE' : `${state.master}%`}</span>
          </div>
          <Slider value={state.master} onChange={(v) => store.setMaster(v)} ariaLabel="Master gain" />
        </div>
        <Btn size="sm" variant={state.muted ? 'primary' : 'outline'} onClick={() => store.toggleMute()}>
          {state.muted ? 'Unmute' : 'Mute'}
        </Btn>
      </div>

      <div className="mt-4 flex-1 space-y-2 border-t border-white/[0.06] pt-3">
        <div className="flex items-center justify-between text-[9.5px]   text-white/30">
          <span>Outputs</span>
          <span>{outputs.length} live</span>
        </div>
        {outputs.length === 0 && (
          <div className="rounded-lg border border-dashed border-white/10 px-3 py-6 text-center text-[11px] text-white/30">
            No outputs enabled. Flip a device on to start routing.
          </div>
        )}
        {outputs.map((device) => (
          <div key={device.id} className="flex items-center gap-2">
            <span className="w-20 shrink-0 truncate text-[10.5px] text-white/50">{device.name}</span>
            <div className="flex-1">
              <LevelMeter deviceId={device.id} bars={22} className="h-2.5 w-full" />
            </div>
            <span className="w-6 shrink-0 text-right font-mono text-[9px] text-white/30">{device.volume}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function MixerView() {
  const state = useChorus()
  const outputs = activeDevices(state)
  const latency = maxLatency(state)

  return (
    <div className="space-y-4">
      {/* summary */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Headphones, label: 'Outputs enabled', value: `${outputs.length}`, note: `of ${state.devices.length} available` },
          { icon: Timer, label: 'Max latency offset', value: `${latency} ms`, note: 'all outputs aligned' },
          { icon: SlidersHorizontal, label: 'EQ curves active', value: `${state.devices.filter((d) => d.eqOn).length}`, note: 'per-device, independent' },
          { icon: SlidersHorizontal, label: 'Sources routed', value: `${Object.values(state.sources).filter((s) => s.active).length}`, note: 'demo · mic · system · file' },
        ].map((stat) => (
          <div key={stat.label} className="rise-in lift liquid-trim rounded-xl border border-white/[0.07] bg-white/[0.022] p-3.5">
            <div className="flex items-center gap-2 text-[10px] font-semibold   text-white/35">
              <stat.icon size={11} /> {stat.label}
            </div>
            <div className="mt-2 text-[22px] font-semibold leading-none tracking-tight text-white">{stat.value}</div>
            <div className="mt-1 text-[10.5px] text-white/30">{stat.note}</div>
          </div>
        ))}
      </div>

      <ProfileStrip />

      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <div className="panel rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
              <Layers size={12} className="accent-text" /> Sources &amp; routing
            </div>
            <span className="font-mono text-[9px] text-white/25">A–F = outputs</span>
          </div>
          <div className="mt-3 space-y-2.5">
            {(['demo', 'mic', 'system', 'file'] as SourceId[]).map((id) => (
              <SourceRow key={id} id={id} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-white/10 px-3 py-2.5 text-[10.5px] text-white/30">
            <Mic2 size={11} /> Voice changer is {state.voice.enabled ? 'live on the mic path' : 'bypassed'} ·
            <button className="text-white/60 underline-offset-2 hover:underline" onClick={() => store.setView('voice')}>
              open voice rack
            </button>
          </div>
        </div>
        <MasterPanel />
      </div>

      <div>
        <div className="mb-2.5 flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
            <Volume2 size={12} className="accent-text" /> Output devices
          </div>
          <button
            onClick={() => store.setView('devices')}
            className="text-[11px] text-white/35 transition-colors hover:text-white"
          >
            Manage devices →
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {state.devices.map((device, index) => (
            <DeviceCard key={device.id} device={device} index={index} />
          ))}
        </div>
      </div>
    </div>
  )
}

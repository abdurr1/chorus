import { useState } from 'react'
import { BarChart3, Check, Copy, RotateCcw, Sparkles, Wand2 } from 'lucide-react'
import { Btn, EqCurve, Fader, LevelMeter, Spectrum, Toggle, cn, notify } from '../components/ui'
import { BANDS, EQ_PRESETS, bandLabel } from '../lib/presets'
import { store, useChorus } from '../lib/store'
import { KindIcon, deviceColor, signed } from './helpers'

export default function EQPanel() {
  const state = useChorus()
  const [selectedId, setSelectedId] = useState(state.devices[0]?.id ?? '')
  const device = state.devices.find((d) => d.id === selectedId) ?? state.devices[0]
  const color = device ? deviceColor(device.kind) : 'var(--accent)'
  const activePreset = device
    ? EQ_PRESETS.find((p) => p.gains.every((g, i) => Math.abs(g - device.eq[i]) < 0.6))?.id
    : undefined

  if (!device) {
    return (
      <div className="panel rounded-2xl p-10 text-center text-[13px] text-white/40">
        Add an output device to build an EQ curve.
      </div>
    )
  }

  const copyToAll = () => {
    store.set({
      ...store.get(),
      devices: store.get().devices.map((d) => ({ ...d, eq: [...device.eq], eqOn: true })),
    })
    notify(`Curve copied to ${store.get().devices.length} outputs`, 'ok')
  }

  const bandTone = (gain: number) =>
    gain > 0.5 ? 'text-emerald-300' : gain < -0.5 ? 'text-rose-300' : 'text-white/40'

  return (
    <div className="space-y-4">
      {/* device selector */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {state.devices.map((d) => {
          const active = d.id === device.id
          return (
            <button
              key={d.id}
              onClick={() => setSelectedId(d.id)}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 transition-all',
                active
                  ? 'border-white/20 bg-white/[0.07]'
                  : 'border-white/[0.07] bg-white/[0.02] hover:border-white/15',
              )}
            >
              <span style={{ color: deviceColor(d.kind) }}>
                <KindIcon kind={d.kind} size={13} />
              </span>
              <span className={cn('text-[12px]', active ? 'text-white' : 'text-white/55')}>{d.name}</span>
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  d.enabled ? 'bg-emerald-400' : 'bg-white/20',
                )}
              />
            </button>
          )
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
        {/* curve + faders */}
        <div className="panel rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span style={{ color }}>
                  <KindIcon kind={device.kind} size={15} />
                </span>
                <h2 className="text-[14.5px] font-medium text-white/90">{device.name}</h2>
                <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[8.5px]   text-white/35">
                  {activePreset ? EQ_PRESETS.find((p) => p.id === activePreset)?.name : 'custom'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-white/35">
                Ten bands · ±12 dB · independent from every other output
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                <span className="text-[10px]   text-white/35">EQ</span>
                <Toggle
                  small
                  on={device.eqOn}
                  onChange={(v) => store.updateDevice(device.id, { eqOn: v })}
                  label="EQ bypass"
                />
              </div>
              <Btn
                size="sm"
                variant="outline"
                onClick={() => {
                  store.updateDevice(device.id, { eq: EQ_PRESETS[0].gains })
                  notify('Curve flattened', 'info')
                }}
                icon={<RotateCcw size={12} />}
              >
                Reset
              </Btn>
              <Btn size="sm" variant="outline" onClick={copyToAll} icon={<Copy size={12} />}>
                Copy to all
              </Btn>
            </div>
          </div>

          {/* spectrum-style graph */}
          <div className="relative mt-4 overflow-hidden rounded-xl border border-white/[0.07] bg-black/35">
            <div
              className="absolute inset-0 opacity-[0.35]"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
                backgroundSize: '100% 25%, 10% 100%',
              }}
            />
            <div className="absolute inset-y-0 left-1 flex flex-col justify-between py-2 font-mono text-[8.5px] text-white/25">
              {['+12', '+6', '0', '−6', '−12'].map((l) => (
                <span key={l}>{l}</span>
              ))}
            </div>
            <div className="relative px-6 py-3">
              <Spectrum className="pointer-events-none absolute inset-x-6 bottom-2 h-12 w-[calc(100%-3rem)] opacity-50 mix-blend-screen" />
              <EqCurve
                gains={device.eqOn ? device.eq : BANDS.map(() => 0)}
                height={132}
                stroke={device.eqOn ? color : 'rgba(255,255,255,0.25)'}
              />
              <div className="mt-1 flex justify-between font-mono text-[8.5px] text-white/25">
                {BANDS.map((b) => (
                  <span key={b}>{bandLabel(b)}</span>
                ))}
              </div>
            </div>
            {!device.eqOn && (
              <div className="absolute inset-0 grid place-items-center bg-black/30">
                <span className="rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[9px]   text-white/50">
                  eq bypassed
                </span>
              </div>
            )}
          </div>

          {/* faders */}
          <div className="mt-4 grid grid-cols-10 gap-1 sm:gap-2">
            {BANDS.map((band, i) => (
              <div key={band} className="flex flex-col items-center gap-1">
                <span className={cn('font-mono text-[9px] tabular', bandTone(device.eq[i]))}>
                  {signed(device.eq[i], 1)}
                </span>
                <Fader
                  value={device.eq[i]}
                  min={-12}
                  max={12}
                  step={0.5}
                  onChange={(v) => store.setBand(device.id, i, v)}
                  height={150}
                  accent={color}
                />
                <span className="font-mono text-[9px] text-white/35">{bandLabel(band)}</span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[10.5px] text-white/30">
            <span>Drag a fader · double-click to zero it · arrow keys nudge</span>
            <span className="flex items-center gap-2">
              <span style={{ color }} className="flex items-center gap-1">
                <BarChart3 size={11} /> {device.eqOn ? 'processing' : 'bypassed'}
              </span>
            </span>
          </div>
        </div>

        {/* side column */}
        <div className="space-y-4">
          <div className="panel rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
                <Wand2 size={12} className="accent-text" /> Presets
              </div>
              <span className="font-mono text-[9px] text-white/25">applies to this device</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {EQ_PRESETS.map((preset) => {
                const active = activePreset === preset.id
                return (
                  <button
                    key={preset.id}
                    onClick={() => {
                      store.applyEq(device.id, preset.id)
                      notify(`${preset.name} loaded on ${device.name}`, 'ok')
                    }}
                    className={cn(
                      'group relative overflow-hidden rounded-xl border p-2.5 text-left transition-all',
                      active
                        ? 'border-[var(--accent)]/45 bg-[var(--accent)]/10'
                        : 'border-white/[0.07] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-medium text-white/85">{preset.name}</span>
                      {active && <Check size={11} className="accent-text" />}
                    </div>
                    <span className="text-[9.5px] text-white/30">{preset.blurb}</span>
                    <div className="mt-1.5 opacity-70">
                      <EqCurve
                        gains={preset.gains}
                        height={26}
                        filled={false}
                        stroke={active ? 'var(--accent)' : 'rgba(255,255,255,0.35)'}
                      />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="panel rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
                <Sparkles size={12} className="accent-text" /> All outputs
              </div>
              <span className="font-mono text-[9px] text-white/25">{state.devices.filter((d) => d.eqOn).length} active</span>
            </div>
            <div className="mt-3 space-y-2">
              {state.devices.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedId(d.id)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors',
                    d.id === device.id
                      ? 'border-white/15 bg-white/[0.05]'
                      : 'border-transparent hover:bg-white/[0.03]',
                  )}
                >
                  <span style={{ color: deviceColor(d.kind) }}>
                    <KindIcon kind={d.kind} size={12} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11.5px] text-white/70">{d.name}</div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <EqCurve
                        gains={d.eq}
                        height={14}
                        filled={false}
                        stroke={d.eqOn ? deviceColor(d.kind) : 'rgba(255,255,255,0.2)'}
                      />
                    </div>
                  </div>
                  <div className="w-14 shrink-0">
                    <LevelMeter deviceId={d.id} bars={10} className="h-2 w-full" />
                  </div>
                  <span className={cn('size-1.5 shrink-0 rounded-full', d.eqOn ? 'bg-emerald-400' : 'bg-white/15')} />
                </button>
              ))}
            </div>
            <div className="mt-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5 text-[10.5px] leading-relaxed text-white/30">
              Curves are stored per device, per profile. Switching to Movie Night restores the exact
              curves you saved there.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

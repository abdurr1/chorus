import {
  AudioWaveform,
  Check,
  Mic2,
  MicOff,
  Radio,
  ShieldCheck,
  Sparkles,
  Volume2,
  Waves,
} from 'lucide-react'
import { Badge, Btn, Knob, LevelMeter, Spectrum, Toggle, cn, notify } from '../components/ui'
import { VOICE_PRESETS } from '../lib/presets'
import { store, useChorus } from '../lib/store'

const APPS = ['Discord', 'Zoom', 'Google Meet', 'Twitch', 'Chrome', 'Steam', 'OBS', 'Teams']

export default function VoicePanel() {
  const state = useChorus()
  const voice = state.voice
  const armed = state.sources.mic.active

  const arm = () => {
    store.toggleSource('mic')
  }

  return (
    <div className="space-y-4">
      {/* status bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.022] p-4">
        <div
          className={cn(
            'grid size-11 place-items-center rounded-xl border',
            armed
              ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
              : 'border-white/10 bg-white/[0.03] text-white/35',
          )}
        >
          {armed ? <Mic2 size={18} /> : <MicOff size={18} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13.5px] font-medium text-white/90">
              {armed ? 'Microphone armed' : 'Microphone idle'}
            </span>
            <Badge
              dot={armed}
              className={armed ? '!border-emerald-400/25 !text-emerald-300' : undefined}
            >
              {armed ? 'live on the mic path' : 'not capturing'}
            </Badge>
          </div>
          <p className="mt-1 text-[11.5px] text-white/35">
            {armed
              ? 'Your real headset mic is processed, then every app receives the shaped voice.'
              : 'Arm the mic to hear the pitch engine. Nothing is recorded or uploaded.'}
          </p>
        </div>
        <div className="flex w-40 flex-col gap-1">
          <div className="flex items-center justify-between text-[9px]   text-white/30">
            <span>Input</span>
            <span>{armed ? 'hearing input' : 'silent'}</span>
          </div>
          <LevelMeter deviceId={state.devices[0]?.id ?? ''} bars={16} className="h-3 w-full" />
        </div>
        <Btn size="sm" variant={armed ? 'primary' : 'outline'} onClick={arm}>
          {armed ? 'Disarm mic' : 'Arm mic'}
        </Btn>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        {/* rack */}
        <div className="panel rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
                <AudioWaveform size={12} className="accent-text" /> Voice rack
              </div>
              <p className="mt-1 text-[11px] text-white/35">
                Granular pitch shifter · ring modulator · waveshaper · formant filter
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
              <span className="text-[10px]   text-white/35">Bypass</span>
              <Toggle
                small
                on={voice.enabled}
                onChange={(v) => store.setVoice({ enabled: v })}
                label="Voice changer"
              />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl border border-white/[0.06] bg-black/25 p-4 sm:grid-cols-6">
            <Knob label="Pitch" value={voice.pitch} min={-12} max={12} unit=" st" onChange={(v) => store.setVoice({ pitch: v, preset: 'custom' })} />
            <Knob label="Formant" value={voice.formant} min={-12} max={12} onChange={(v) => store.setVoice({ formant: v, preset: 'custom' })} />
            <Knob label="Robot" value={voice.robot} min={0} max={100} unit="%" onChange={(v) => store.setVoice({ robot: v, preset: 'custom' })} />
            <Knob label="Drive" value={voice.drive} min={0} max={100} unit="%" onChange={(v) => store.setVoice({ drive: v, preset: 'custom' })} />
            <Knob label="Tone" value={voice.tone} min={-100} max={100} onChange={(v) => store.setVoice({ tone: v, preset: 'custom' })} />
            <Knob label="Mix" value={voice.mix} min={0} max={100} unit="%" onChange={(v) => store.setVoice({ mix: v })} />
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.022] px-3 py-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck size={14} className="accent-text" />
                <div>
                  <div className="text-[11.5px] text-white/80">Noise suppression</div>
                  <div className="text-[10px] text-white/30">fans, keys, traffic</div>
                </div>
              </div>
              <Toggle
                small
                on={voice.noiseSuppression}
                onChange={(v) => store.setVoice({ noiseSuppression: v })}
                label="Noise suppression"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.022] px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Volume2 size={14} className="accent-text" />
                <div>
                  <div className="text-[11.5px] text-white/80">Self monitor</div>
                  <div className="text-[10px] text-white/30">hear yourself in the mix</div>
                </div>
              </div>
              <Toggle
                small
                on={voice.monitor}
                onChange={(v) => {
                  store.setVoice({ monitor: v })
                  store.setSourceLevel('mic', v ? 60 : 80)
                }}
                label="Self monitor"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
            <span className="text-[10.5px] text-white/30">
              Current chain: pitch {voice.pitch > 0 ? '+' : ''}
              {voice.pitch} st · robot {voice.robot}% · drive {voice.drive}%
            </span>
            <Btn
              size="sm"
              variant="soft"
              icon={<Sparkles size={12} />}
              onClick={() => {
                notify(`${voice.preset === 'custom' ? 'Custom voice' : VOICE_PRESETS.find((v) => v.id === voice.preset)?.name} saved to presets`, 'ok')
              }}
            >
              Save as preset
            </Btn>
          </div>
        </div>

        {/* right column */}
        <div className="space-y-4">
          <div className="panel rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
                <Waves size={12} className="accent-text" /> Voice presets
              </div>
              <span className="font-mono text-[9px] text-white/25">one tap</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {VOICE_PRESETS.map((preset) => {
                const active = voice.preset === preset.id
                return (
                  <button
                    key={preset.id}
                    onClick={() => {
                      store.applyVoicePreset(preset.id)
                      notify(`${preset.name} voice applied`, 'ok')
                    }}
                    className={cn(
                      'rounded-xl border px-3 py-2 text-left transition-all',
                      active
                        ? 'border-[var(--accent)]/45 bg-[var(--accent)]/10'
                        : 'border-white/[0.07] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-medium text-white/85">{preset.name}</span>
                      {active && <Check size={10} className="accent-text" />}
                    </div>
                    <div className="text-[9.5px] text-white/30">{preset.blurb}</div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="panel rounded-2xl p-4">
            <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
              <Radio size={12} className="accent-text" /> What apps hear
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[16px] font-medium text-white/85">
                {voice.preset === 'custom'
                  ? 'Custom voice'
                  : VOICE_PRESETS.find((p) => p.id === voice.preset)?.name ?? 'Natural'}
              </span>
              <Badge dot={voice.enabled && armed} className={voice.enabled && armed ? '!border-emerald-400/25 !text-emerald-300' : undefined}>
                {voice.enabled && armed ? 'Live' : 'Bypassed'}
              </Badge>
            </div>
            <div className="mt-3 h-20 overflow-hidden rounded-xl border border-white/[0.06] bg-black/35 p-2">
              <Spectrum bars={40} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {APPS.map((app) => (
                <span
                  key={app}
                  className="rounded-full border border-white/[0.08] bg-white/[0.02] px-2.5 py-1 text-[10.5px] text-white/45"
                >
                  {app}
                </span>
              ))}
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-white/30">
              No virtual microphone to select. The processed signal rides the real mic, so every app
              picks it up automatically.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

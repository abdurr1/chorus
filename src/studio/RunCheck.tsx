import { useMemo, useState } from 'react'
import { Check, Headphones, Mic2, Volume2, X } from 'lucide-react'
import { Btn, cn, notify } from '../components/ui'
import { engine } from '../lib/audio'
import { bootEngine } from '../lib/boot'
import { activeDevices, store, useChorus } from '../lib/store'

/**
 * Short first-run pass: hear each enabled output, arm the microphone, done.
 * Nothing is blocking — it can be skipped, and Settings can reopen it later.
 */
export default function RunCheck({ onClose }: { onClose: () => void }) {
  const state = useChorus()
  const outputs = activeDevices(state)
  const [step, setStep] = useState(0)
  const [heard, setHeard] = useState<Record<string, boolean>>({})
  const confirmed = useMemo(
    () => outputs.filter((device) => heard[device.id]).length,
    [outputs, heard],
  )

  const chirp = async (id: string) => {
    await bootEngine()
    if (!engine.testTone(id)) notify('That output is not routed yet — wait a second and retry', 'warn')
  }

  const finish = () => {
    store.setOnboarded(true)
    notify('Audio check saved', 'ok')
    onClose()
  }

  const skip = () => {
    store.setOnboarded(true)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Audio check"
    >
      <div className="pop-in glass-strong w-full max-w-lg rounded-2xl p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[9px] font-semibold text-white/30">STEP {step + 1} OF 3</div>
            <h2 className="mt-0.5 text-[15px] font-semibold tracking-tight">
              {step === 0 ? 'Hear every output' : step === 1 ? 'Arm the microphone' : 'You are set'}
            </h2>
            <p className="mt-1 text-[11.5px] text-white/40">
              {step === 0
                ? 'Send a chirp to each pair and tick the ones you can hear.'
                : step === 1
                  ? 'The voice changer lives on this path; skip it if you only route playback.'
                  : 'Chorus keeps these settings in this session. Reopen this check from Settings anytime.'}
            </p>
          </div>
          <button onClick={skip} className="rounded-lg p-1 text-white/40 hover:text-white" aria-label="Skip audio check">
            <X size={15} />
          </button>
        </div>

        {step === 0 && (
          <div className="mt-4 space-y-2">
            {outputs.length === 0 && (
              <div className="rounded-xl border border-dashed border-white/12 px-3 py-6 text-center text-[11.5px] text-white/35">
                No outputs are enabled. Turn one on in Devices, then run this check again.
              </div>
            )}
            {outputs.map((device) => (
              <div
                key={device.id}
                className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5"
              >
                <Headphones size={14} className="shrink-0 text-white/35" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] text-white/85">{device.name}</div>
                  <div className="truncate font-mono text-[9px] text-white/30">
                    {device.real ? 'real output' : 'demo device'}
                  </div>
                </div>
                <button
                  onClick={() => void chirp(device.id)}
                  className="rounded-lg border border-white/12 px-2 py-1 text-[10px] text-white/60 transition-colors hover:border-white/25 hover:text-white"
                >
                  Chirp
                </button>
                <button
                  onClick={() => setHeard((h) => ({ ...h, [device.id]: !h[device.id] }))}
                  aria-pressed={!!heard[device.id]}
                  className={cn(
                    'flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] transition-colors',
                    heard[device.id]
                      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                      : 'border-white/10 text-white/40 hover:text-white/70',
                  )}
                >
                  {heard[device.id] ? <Check size={10} /> : <Volume2 size={10} />} Heard
                </button>
              </div>
            ))}
          </div>
        )}

        {step === 1 && (
          <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-3">
            <div className="flex items-center gap-2 text-[12px] text-white/80">
              <Mic2 size={13} className={state.sources.mic.active ? 'text-emerald-400' : 'text-white/35'} />
              Microphone {state.sources.mic.active ? 'armed' : 'is off'}
            </div>
            <p className="mt-1 text-[10.5px] text-white/35">
              {state.sources.mic.active
                ? 'Voice processing is on the live path to every enabled output.'
                : 'Windows may ask for permission the first time you arm it.'}
            </p>
            <Btn
              size="sm"
              variant="outline"
              className="mt-2.5"
              onClick={() => {
                void bootEngine()
                store.toggleSource('mic')
              }}
            >
              {state.sources.mic.active ? 'Disarm microphone' : 'Arm microphone'}
            </Btn>
          </div>
        )}

        {step === 2 && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-[11.5px]">
              <span className="text-white/60">Outputs confirmed</span>
              <span className="font-mono text-white/80">
                {confirmed} / {outputs.length}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-[11.5px]">
              <span className="text-white/60">Microphone</span>
              <span className="font-mono text-white/80">{state.sources.mic.active ? 'armed' : 'not armed'}</span>
            </div>
            {state.demoMode && (
              <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-3 py-2.5 text-[10.5px] text-amber-100/85">
                Only demo devices were reported by Windows, so sound is going to the system default output.
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between">
          <button onClick={skip} className="text-[11px] text-white/35 hover:text-white/70">
            Skip for now
          </button>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <Btn size="sm" variant="ghost" onClick={() => setStep((s) => s - 1)}>
                Back
              </Btn>
            )}
            {step < 2 ? (
              <Btn size="sm" onClick={() => setStep((s) => s + 1)}>
                {step === 0 && outputs.length > 0 && confirmed === 0 ? 'Continue anyway' : 'Next'}
              </Btn>
            ) : (
              <Btn size="sm" onClick={finish} icon={<Check size={12} />}>
                Save and open the studio
              </Btn>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

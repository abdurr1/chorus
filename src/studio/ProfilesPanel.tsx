import { useEffect, useState } from 'react'
import { Check, Command, Headphones, Plus, Sparkles, Trash2, Zap } from 'lucide-react'
import { Btn, cn, notify } from '../components/ui'
import { PROFILE_PRESETS } from '../lib/presets'
import { store, useChorus } from '../lib/store'
import type { Device } from '../lib/types'

type Snapshot = {
  id: string
  name: string
  createdAt: number
  devices: Device[]
  master: number
}

const SNAP_KEY = 'chorus.snapshots.v1'

function loadSnapshots(): Snapshot[] {
  try {
    const raw = localStorage.getItem(SNAP_KEY)
    return raw ? (JSON.parse(raw) as Snapshot[]) : []
  } catch {
    return []
  }
}

export default function ProfilesPanel() {
  const state = useChorus()
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [name, setName] = useState('')

  useEffect(() => {
    setSnapshots(loadSnapshots())
  }, [])

  const persist = (next: Snapshot[]) => {
    setSnapshots(next)
    try {
      localStorage.setItem(SNAP_KEY, JSON.stringify(next))
    } catch {
      /* storage full */
    }
  }

  const capture = () => {
    const snapshot: Snapshot = {
      id: `snap-${Date.now()}`,
      name: name.trim() || `Setup ${snapshots.length + 1}`,
      createdAt: Date.now(),
      devices: store.get().devices.map((d) => ({ ...d })),
      master: store.get().master,
    }
    persist([snapshot, ...snapshots].slice(0, 8))
    setName('')
    notify(`${snapshot.name} captured`, 'ok')
  }

  return (
    <div className="space-y-4">
      <div className="panel rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
              <Sparkles size={12} className="accent-text" /> Built-in scenes
            </div>
            <p className="mt-1 text-[11.5px] text-white/35">
              Each scene restores devices, gains, offsets, pans and EQ curves at once.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10.5px] text-white/40">
            <Command size={12} /> ⌘1 – ⌘5
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {PROFILE_PRESETS.map((profile) => {
            const active = state.activeProfile === profile.id
            const enabled = Object.entries(profile.deviceState)
              .filter(([, v]) => v.enabled)
              .map(([id]) => id)
            const devices = enabled
              .map((id) => state.devices.find((d) => d.id === id)?.name)
              .filter(Boolean)
            return (
              <div
                key={profile.id}
                className={cn(
                  'relative overflow-hidden rounded-2xl border p-4 transition-all',
                  active
                    ? 'border-white/20 bg-white/[0.06]'
                    : 'border-white/[0.07] bg-white/[0.022] hover:border-white/15 hover:bg-white/[0.04]',
                )}
              >
                <div
                  className="pointer-events-none absolute -right-10 -top-10 size-28 rounded-full opacity-25 blur-2xl"
                  style={{ background: profile.accent }}
                />
                <div className="relative flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="grid size-8 place-items-center rounded-lg border text-[10px] font-bold"
                      style={{
                        borderColor: `${profile.accent}45`,
                        background: `${profile.accent}18`,
                        color: profile.accent,
                      }}
                    >
                      {profile.hotkey.replace('⌘', '')}
                    </span>
                    <div>
                      <div className="text-[13px] font-medium text-white/90">{profile.name}</div>
                      <div className="font-mono text-[9px]   text-white/30">
                        {profile.tag}
                      </div>
                    </div>
                  </div>
                  {active && <Check size={13} className="accent-text" />}
                </div>
                <p className="relative mt-3 text-[11.5px] leading-relaxed text-white/40">{profile.blurb}</p>
                <div className="relative mt-3 space-y-1">
                  {devices.slice(0, 3).map((device) => (
                    <div key={device} className="flex items-center gap-1.5 text-[10.5px] text-white/45">
                      <Headphones size={9} className="text-white/25" /> {device}
                    </div>
                  ))}
                </div>
                <div className="relative mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                  <span className="font-mono text-[9.5px] text-white/30">master {profile.master}%</span>
                  <Btn
                    size="sm"
                    variant={active ? 'soft' : 'outline'}
                    onClick={() => {
                      store.applyProfile(profile.id)
                      notify(`${profile.name} recalled`, 'ok')
                    }}
                    icon={<Zap size={11} />}
                  >
                    {active ? 'Active' : 'Recall'}
                  </Btn>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="panel rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[10.5px] font-semibold   text-white/40">
              <Plus size={12} className="accent-text" /> Your snapshots
            </div>
            <p className="mt-1 text-[11.5px] text-white/35">
              Capture the current room exactly as it is right now — every fader, curve and offset.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name this setup"
              className="h-9 w-44 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-[12px] text-white/85 outline-none placeholder:text-white/25 focus:border-[var(--accent)]/50"
            />
            <Btn size="sm" onClick={capture} icon={<Plus size={12} />}>
              Capture
            </Btn>
            <Btn
              size="sm"
              variant="outline"
              onClick={() => {
                const blob = new Blob([JSON.stringify(snapshots, null, 2)], { type: 'application/json' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = 'chorus-snapshots.json'
                a.click()
                URL.revokeObjectURL(url)
                notify('Snapshots exported', 'ok')
              }}
            >
              Export
            </Btn>
            <label className="inline-flex cursor-pointer items-center">
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const reader = new FileReader()
                  reader.onload = () => {
                    try {
                      const parsed = JSON.parse(String(reader.result))
                      if (!Array.isArray(parsed)) throw new Error('bad shape')
                      persist([...parsed, ...snapshots].slice(0, 8))
                      notify(`Imported ${parsed.length} snapshot(s)`, 'ok')
                    } catch {
                      notify('Could not read snapshot file', 'warn')
                    }
                  }
                  reader.readAsText(file)
                  e.target.value = ''
                }}
              />
              <span className="inline-flex h-8 items-center rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-[11px] text-white/70 hover:bg-white/[0.06]">
                Import
              </span>
            </label>
          </div>
        </div>

        {snapshots.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-10 text-center text-[12px] text-white/30">
            Nothing captured yet. Hit capture and this exact mix becomes a one-click scene.
          </div>
        ) : (
          <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {snapshots.map((snap) => (
              <div
                key={snap.id}
                className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.022] p-3"
              >
                <div className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-white/40">
                  <Headphones size={13} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] text-white/85">{snap.name}</div>
                  <div className="font-mono text-[9px]   text-white/30">
                    {snap.devices.filter((d) => d.enabled).length} outputs ·{' '}
                    {new Date(snap.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                <Btn
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    store.set({
                      ...store.get(),
                      devices: snap.devices.map((d) => ({ ...d })),
                      master: snap.master,
                      activeProfile: snap.id,
                    })
                    notify(`${snap.name} restored`, 'ok')
                  }}
                >
                  Apply
                </Btn>
                <button
                  onClick={() => persist(snapshots.filter((s) => s.id !== snap.id))}
                  className="text-white/25 transition-colors hover:text-rose-400"
                  title="Delete snapshot"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

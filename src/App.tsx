import { useEffect } from 'react'
import { lazy, Suspense } from 'react'
import Landing from './landing/Landing'
const Studio = lazy(() => import('./studio/Studio'))
import { Toaster, notify } from './components/ui'
import { store, useChorus } from './lib/store'
import { engine } from './lib/audio'
import { bootEngine, refreshDevices } from './lib/boot'
import { ACCENTS, PROFILE_PRESETS } from './lib/presets'

export default function App() {
  const state = useChorus()

  // accent theme
  useEffect(() => {
    const found = ACCENTS.find((a) => a.hex === state.accent) ?? ACCENTS[0]
    document.documentElement.style.setProperty('--accent', found.hex)
  }, [state.accent])

  // bind the audio engine to the store
  useEffect(() => {
    store.bindEngine((s) => engine.sync(s))
  }, [])

  // unlock audio on the first interaction
  useEffect(() => {
    const arm = () => {
      void bootEngine().then(() => {
        engine.setTransport(store.get().transport)
      })
    }
    window.addEventListener('pointerdown', arm, { once: true, passive: true })
    window.addEventListener('keydown', arm, { once: true })
    return () => {
      window.removeEventListener('pointerdown', arm)
      window.removeEventListener('keydown', arm)
    }
  }, [])

  // transport
  useEffect(() => {
    engine.setTransport(state.transport)
  }, [state.transport])

  // pause the backdrop drift while audio is running so the compositor is not
  // competing with the meters/analysers for GPU time
  useEffect(() => {
    document.documentElement.classList.toggle('engine-live', state.transport)
  }, [state.transport])

  // microphone / system capture
  useEffect(() => {
    let cancelled = false
    if (state.sources.mic.active) {
      void bootEngine()
        .then(() => engine.enableMic(true, state.voice.noiseSuppression))
        .then((ok) => {
          if (cancelled) return
          if (!ok) {
            store.set({
              ...store.get(),
              sources: {
                ...store.get().sources,
                mic: { ...store.get().sources.mic, active: false },
              },
            })
            notify('Microphone permission was blocked — allow mic access to arm it.', 'warn')
          } else {
            notify('Microphone armed. Voice changer is on the live path.', 'ok')
          }
        })
    } else {
      void engine.enableMic(false, true)
    }
    return () => {
      cancelled = true
    }
  }, [state.sources.mic.active, state.voice.noiseSuppression])

  useEffect(() => {
    let cancelled = false
    if (state.sources.system.active) {
      void bootEngine()
        .then(() => engine.enableSystem(true))
        .then((ok) => {
          if (cancelled) return
          if (!ok) {
            store.set({
              ...store.get(),
              sources: {
                ...store.get().sources,
                system: { ...store.get().sources.system, active: false },
              },
            })
            notify('Tab audio capture needs a browser tab or window with audio.', 'warn')
          } else {
            notify('System audio captured into the graph.', 'ok')
          }
        })
    } else {
      void engine.enableSystem(false)
    }
    return () => {
      cancelled = true
    }
  }, [state.sources.system.active])

  // hot-plug: keep the session in step with the operating system
  useEffect(() => {
    const media = navigator.mediaDevices
    if (!media?.addEventListener) return
    let timer: number | undefined
    const onChange = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        void refreshDevices(true)
      }, 800)
    }
    media.addEventListener('devicechange', onChange)
    return () => {
      media.removeEventListener('devicechange', onChange)
      window.clearTimeout(timer)
    }
  }, [])

  // after sleep or refocusing, resume anything the OS suspended
  useEffect(() => {
    const wake = () => {
      if (document.visibilityState === 'visible') engine.unlock()
    }
    window.addEventListener('focus', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      window.removeEventListener('focus', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [])

  // shortcuts registered by the desktop shell, so they work while a game has focus
  useEffect(() => {
    const api = window.chorus
    if (!api?.onHotkey) return
    return api.onHotkey((key) => {
      if (key === 'space') {
        const next = !store.get().transport
        store.setTransport(next)
        engine.setTransport(next)
        if (next) void bootEngine()
        return
      }
      if (key === 'm') {
        store.toggleMute()
        return
      }
      const index = Number(key) - 1
      const profile = PROFILE_PRESETS[index]
      if (profile && /^[1-5]$/.test(key)) {
        store.applyProfile(profile.id)
        notify(`${profile.name} recalled`, 'ok')
      }
    })
  }, [])

  // profile hotkeys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return
      if (state.page !== 'studio') return
      const index = Number(e.key) - 1
      const profile = PROFILE_PRESETS[index]
      if (profile) {
        e.preventDefault()
        store.applyProfile(profile.id)
        notify(`${profile.name} recalled`, 'ok')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state.page])

  useEffect(() => {
    document.documentElement.classList.toggle('motion-calm', state.reducedMotion)
  }, [state.reducedMotion])

  return (
    <>
      {state.page === 'landing' ? (
        <Landing
          onLaunch={() => {
            void bootEngine()
            store.enterStudio()
            store.setTransport(true)
          }}
        />
      ) : (
        <Suspense fallback={<div className="grid h-screen place-items-center text-mist-300">Loading studio…</div>}>
          <Studio />
        </Suspense>
      )}
      <Toaster />
    </>
  )
}

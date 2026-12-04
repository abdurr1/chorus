import { engine, pickRealSinks, devicesFromOutputs } from './audio'
import { store } from './store'
import { notify } from '../components/ui'

const DEMO_IDS = new Set([
  'airpods-max',
  'sony-xm5',
  'bose-ultra',
  'hd600-dac',
  'sonos-beam',
  'jabra-evolve',
])

let booting: Promise<void> | null = null

/** Unlocks audio and creates the output graph. Must run from a user gesture. */
export function bootEngine(): Promise<void> {
  if (booting) return booting
  booting = (async () => {
    try {
      const outputs = await engine.discoverSinks()
      if (outputs.length > 0) {
        const state = store.get()
        const isDemo = state.devices.some((d) => DEMO_IDS.has(d.id))
        store.setDemoMode(false)
        if (isDemo || state.devices.length !== outputs.length) {
          store.setDevices(devicesFromOutputs(outputs))
        }
        engine.realSinks = pickRealSinks(store.get().devices, outputs)
      } else {
        store.setDemoMode(true)
      }
      await engine.start()
      engine.initDemoSource()
      engine.setTransport(store.get().transport)
    } catch {
      booting = null
      /* boot failed; allow retry */
    }
  })()
  return booting
}

/**
 * Re-enumerates outputs and folds the result into the running session.
 * Existing outputs keep their volume, EQ, latency and routing; new ones join
 * enabled; outputs that disappeared are removed and reported.
 */
export async function refreshDevices(announce = false): Promise<number> {
  const outputs = await engine.discoverSinks()
  const before = store.get().devices
  if (outputs.length === 0) {
    store.setDemoMode(true)
    if (announce) notify('No audio outputs detected — staying in the demo room', 'warn')
    return 0
  }
  const fresh = devicesFromOutputs(outputs)
  const lost = before.filter((d) => d.real && !fresh.some((f) => f.id === d.id))
  const added = fresh.filter((f) => !before.some((b) => b.id === f.id))

  engine.realSinks = pickRealSinks(fresh, outputs)
  store.setDemoMode(false)
  store.mergeDevices(fresh)
  engine.unlock()

  if (announce) {
    if (added.length) notify(`${added.map((d) => d.name).join(', ')} connected`, 'ok')
    if (lost.length) notify(`${lost.map((d) => d.name).join(', ')} disconnected`, 'warn')
    if (!added.length && !lost.length) notify(`${fresh.length} outputs confirmed`, 'info')
  }
  return fresh.length
}

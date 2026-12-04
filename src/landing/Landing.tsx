import { useEffect, useState } from 'react'
import { AudioLines, Bluetooth, Cable, ChevronDown, Headphones, Monitor } from 'lucide-react'
import { Btn, EqCurve, Reveal, SectionTitle, cn } from '../components/ui'
import { EQ_PRESETS } from '../lib/presets'

const NAV = [
  { label: 'Features', href: '#features' },
  { label: 'Equalizer', href: '#eq' },
  { label: 'Voice', href: '#voice' },
  { label: 'Bridge', href: '#bridge' },
  { label: 'Questions', href: '#faq' },
]

function Logo({ small }: { small?: boolean }) {
  const size = small ? 24 : 28
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="grid place-items-center rounded-[3px] bg-[var(--accent)] text-[#17140f]"
        style={{ width: size, height: size }}
      >
        <AudioLines size={small ? 14 : 16} strokeWidth={2.6} />
      </div>
      <div className="leading-tight">
        <div className={cn('font-semibold  text-[#f1ece2]', small ? 'text-[14px]' : 'text-[15px]')}>
          Chorus
        </div>
        {!small && <div className="text-[11px] text-[#8b8578]">multi-output audio router</div>}
      </div>
    </div>
  )
}

function useMeterBars(count: number) {
  const [bars, setBars] = useState<number[]>(() => new Array(count).fill(0.2))
  useEffect(() => {
    const id = setInterval(() => {
      setBars((prev) =>
        prev.map((v, i) => {
          const target = Math.abs(Math.sin(Date.now() / (460 + i * 41) + i)) * (0.85 - i / (count * 2))
          return Math.max(0.08, v * 0.6 + target * 0.5)
        }),
      )
    }, 200)
    return () => clearInterval(id)
  }, [count])
  return bars
}

function HeroConsole() {
  const bars = useMeterBars(9)
  const devices = [
    { name: 'AirPods Max', detail: 'Bluetooth 5.3', latency: '+45 ms', vol: 78, icon: Bluetooth },
    { name: 'Sony WH-1000XM5', detail: 'Bluetooth 5.2', latency: '0 ms', vol: 66, icon: Bluetooth },
    { name: 'Sennheiser HD 600', detail: 'USB DAC · 48 kHz', latency: '0 ms', vol: 72, icon: Cable },
    { name: 'Sonos Beam', detail: 'HDMI eARC', latency: '+60 ms', vol: 58, icon: Monitor },
  ]

  return (
    <div className="panel rounded-[6px]">
      <div className="flex items-center justify-between border-b border-[#2a2621] px-4 py-2.5">
        <span className="text-[12px] text-[#c7c0b3]">Live session</span>
        <span className="flex items-center gap-1.5 text-[11px] text-[#8b8578]">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          synced · 48 kHz
        </span>
      </div>

      <div className="divide-y divide-[#2a2621]">
        {devices.map((d) => (
          <div key={d.name} className="px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <d.icon size={13} className="shrink-0 text-[#7c766b]" />
                <span className="truncate text-[12.5px] text-[#ece7dd]">{d.name}</span>
              </div>
              <span className="font-mono text-[10px] text-[#8b8578]">{d.latency}</span>
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <span className="w-[92px] shrink-0 truncate font-mono text-[9.5px] text-[#6f6a60]">{d.detail}</span>
              <div className="h-[3px] flex-1 bg-[#2a2621]">
                <div className="h-full bg-[#ded7c9]" style={{ width: `${d.vol}%` }} />
              </div>
              <span className="w-6 text-right font-mono text-[10px] text-[#8b8578]">{d.vol}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 border-t border-[#2a2621] p-4 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-[11px] text-[#8b8578]">
            <span>Master</span>
            <span className="font-mono text-[#c7c0b3]">−3.2 dB</span>
          </div>
          <div className="mt-2 flex h-10 items-end gap-[3px]">
            {bars.map((v, i) => (
              <span
                key={i}
                className="flex-1 bg-[var(--accent)] transition-all duration-200 ease-out"
                style={{ height: `${Math.max(4, v * 100)}%`, opacity: 0.35 + v * 0.65 }}
              />
            ))}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between text-[11px] text-[#8b8578]">
            <span>AirPods Max · Cinema</span>
            <span className="font-mono text-[10px] text-[#6f6a60]">+6 dB</span>
          </div>
          <EqCurve gains={EQ_PRESETS[3].gains} height={40} className="mt-1.5" />
        </div>
      </div>
    </div>
  )
}

const FEATURES = [
  {
    title: 'A fader per listener',
    body: 'Every output keeps its own level, mute and pan. One person can ride the dialogue while another keeps the explosions at full size.',
  },
  {
    title: '10-band EQ, per device',
    body: 'A parametric curve on each sink: low shelf, eight peaking bands, high shelf, ±12 dB. Nine presets, and any curve you draw yourself.',
  },
  {
    title: 'Millisecond latency sync',
    body: 'Bluetooth stacks buffer 50–200 ms apart, which is why two headsets echo. Drag one output 0–250 ms until the pair lines up.',
  },
  {
    title: 'Routing matrix',
    body: 'Pick which sources reach which output. Spotify to the soundbar, the call to the comms headset, a podcast to one ear.',
  },
  {
    title: 'Voice changer on the mic path',
    body: 'Pitch, formant, drive and a granular shift on your real microphone, so Discord and Zoom hear the processed voice.',
  },
  {
    title: 'Ear-split panning',
    body: 'Pan two outputs hard left and right and one headset becomes two channels: work in one ear, music in the other.',
  },
  {
    title: 'Cross-device bridge',
    body: 'Pair a second computer over local Wi-Fi with a four-digit PIN and blend both machines into the same headphones.',
  },
  {
    title: 'Saved scenes',
    body: 'Snapshot the whole room — devices, gains, EQ, delay, pan — and recall it with Ctrl+1…5.',
  },
  {
    title: 'One processing graph',
    body: 'A single Web Audio graph fans out to every sink instead of re-encoding per device, which is why eight outputs cost almost nothing.',
  },
]

const COMPARISON = [
  { label: 'Stream to many outputs at once', chorus: 'Up to 8', os: 'One', vm: 'Cables', hw: 'Wired only' },
  { label: 'Volume per listener', chorus: 'Independent', os: 'Shared', vm: 'Partly', hw: 'Shared' },
  { label: '10-band EQ per device', chorus: 'Yes', os: 'No', vm: 'No', hw: 'No' },
  { label: 'Latency offset in ms', chorus: '0–250', os: 'No', vm: 'No', hw: 'No' },
  { label: 'Per-source routing', chorus: 'Yes', os: 'Partly', vm: 'Partly', hw: 'No' },
  { label: 'Live voice changer', chorus: 'Yes', os: 'No', vm: 'No', hw: 'No' },
  { label: 'Two computers, one headphone', chorus: 'Bridge', os: 'No', vm: 'No', hw: 'Mixing desk' },
  { label: 'Saved scenes + hotkeys', chorus: '5 built in', os: 'No', vm: 'Manual', hw: 'No' },
  { label: 'Time to first sound', chorus: 'Under a minute', os: '—', vm: '30+ minutes', hw: 'Cables' },
]

const VOICE_PRESETS = [
  { name: 'Natural', note: 'Unprocessed path' },
  { name: 'Deep Radio', note: 'Late-night FM · 85 Hz' },
  { name: 'Robot', note: 'Metallic vocoder' },
  { name: 'Anonymous', note: 'Pitch and formant masked' },
  { name: 'Walkie-Talkie', note: 'Band-limited radio' },
  { name: 'Monster', note: 'Sub-octave growl' },
]

const FAQ = [
  {
    q: 'How does one computer drive several headphones at once?',
    a: 'Chorus opens an audio graph per output and fans the same mix into each one. The OS sees several normal outputs; each gets its own gain, EQ, delay and pan. In the browser studio that runs on the Web Audio API, and the desktop build binds the same graph to the system devices.',
  },
  {
    q: 'Do I need a virtual audio cable?',
    a: 'No. The graph is built inside the app, so there is no loopback device to install, no buffer maths and no extra driver beyond the one your headset already uses.',
  },
  {
    q: 'Why do two Bluetooth headsets echo, and can this fix it?',
    a: 'Each Bluetooth stack runs its own buffer, often 50–200 ms apart, so the same sample leaves at two different times. Delay the faster pair until both land together; the offset is stored per device and per scene.',
  },
  {
    q: 'Which headphones and speakers work?',
    a: 'Anything the OS can address: Bluetooth headsets, USB DACs, the 3.5 mm jack, HDMI soundbars and virtual sinks. Routing happens above the driver, so the brand does not matter.',
  },
  {
    q: 'Can the EQ and voice changer run at the same time?',
    a: 'Yes. Each output has its own 10-band curve, and the voice changer sits on the microphone path before the mix, so every output hears the processed voice.',
  },
  {
    q: 'Do I need an account or a key?',
    a: 'No. There is no sign-in, no licence key and no payment anywhere in the app. Open the studio, allow the microphone once if you want to use it, and everything is available.',
  },
]

export default function Landing({ onLaunch }: { onLaunch: () => void }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <div className="min-h-screen bg-transparent">
      <header className="sticky top-0 z-50 border-b border-white/10 glass-strong !rounded-none">
        <div className="mx-auto flex h-[60px] max-w-6xl items-center justify-between px-6">
          <Logo />
          <nav className="hidden items-center gap-6 md:flex">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-[13px] text-[#9c958a] transition-colors hover:text-[#f1ece2]"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <Btn size="sm" onClick={onLaunch}>
            Open the studio
          </Btn>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-14 pt-14 sm:pt-20">
        <div className="grid items-start gap-12 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <Reveal>
              <h1 className="max-w-xl text-[clamp(2.3rem,4.4vw,3.4rem)] font-semibold leading-[1.03]  text-[#f4efe6]">
                Eight outputs from one PC, and nobody hearing a different delay.
              </h1>
            </Reveal>
            <Reveal delay={60}>
              <p className="mt-6 max-w-lg text-[15px] leading-[1.65] text-[#a49d90]">
                Chorus sends the same audio to every headphone, DAC and soundbar at once. Each
                output keeps its own gain, pan, 10-band EQ and millisecond offset, so two Bluetooth
                pairs stay with the picture instead of echoing behind it.
              </p>
            </Reveal>
            <Reveal delay={120}>
              <div className="mt-8 flex flex-wrap items-center gap-5">
                <Btn size="lg" onClick={onLaunch}>
                  Open the studio
                </Btn>
                <a
                  href="#features"
                  className="text-[14px] text-[#a49d90] underline decoration-[#4a453c] underline-offset-4 transition-colors hover:text-[#f1ece2]"
                >
                  What it does
                </a>
              </div>
            </Reveal>
            <Reveal delay={160}>
              <p className="mt-10 max-w-lg border-t border-[#2a2621] pt-5 text-[12.5px] leading-relaxed text-[#8b8578]">
                8 outputs · 10 bands per device · 0–250 ms offset · Bluetooth, USB DACs, HDMI and
                3.5 mm. Runs in the browser, and as a Windows desktop app.
              </p>
            </Reveal>
          </div>
          <Reveal delay={80}>
            <HeroConsole />
          </Reveal>
        </div>
      </section>

      <section id="features" className="border-t border-[#2a2621] scroll-mt-16">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-[0.85fr_1.5fr]">
          <Reveal>
            <SectionTitle
              title="What the system mixer will not do."
              copy="Windows and macOS give one app one sink. Chorus treats the sinks as a group and keeps the controls that matter on each one."
            />
          </Reveal>
          <Reveal delay={60}>
            <dl className="divide-y divide-[#2a2621] border-y border-[#2a2621]">
              {FEATURES.map((f) => (
                <div key={f.title} className="grid gap-1 py-4 sm:grid-cols-[190px_1fr] sm:gap-8">
                  <dt className="text-[13px] font-medium text-[#f1ece2]">{f.title}</dt>
                  <dd className="text-[13px] leading-[1.6] text-[#9c958a]">{f.body}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-[#2a2621]">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-2 md:gap-16">
          <Reveal>
            <h2 className="text-[22px] font-semibold  text-[#f1ece2]">
              What a shared listening session usually looks like
            </h2>
            <ul className="mt-5 divide-y divide-[#2a2621] border-y border-[#2a2621] text-[13px] text-[#9c958a]">
              {[
                'A splitter cable, and a volume knob that suits one person.',
                'Two Bluetooth headsets drifting 200 ms apart.',
                'One app allowed to play, everything else muted.',
                'A friend passing one earbud back and forth.',
              ].map((line) => (
                <li key={line} className="py-3">
                  {line}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={60}>
            <h2 className="text-[22px] font-semibold  text-[#f1ece2]">
              What it looks like with Chorus running
            </h2>
            <div className="mt-5 divide-y divide-[#2a2621] border-y border-[#2a2621]">
              {[
                ['AirPods Max', 82],
                ['Sony WH-1000XM5', 64],
                ['Sennheiser HD 600', 71],
                ['Sonos Beam', 58],
              ].map(([name, vol]) => (
                <div key={name as string} className="flex items-center gap-3 py-3">
                  <span className="w-36 shrink-0 text-[13px] text-[#c7c0b3]">{name as string}</span>
                  <div className="h-[3px] flex-1 bg-[#2a2621]">
                    <div className="h-full bg-[var(--accent)]" style={{ width: `${vol as number}%` }} />
                  </div>
                  <span className="w-6 text-right font-mono text-[10.5px] text-[#8b8578]">{vol as number}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[12.5px] leading-relaxed text-[#8b8578]">
              Four outputs, four independent levels, one mix. The offset on each row carries the
              pair back into sync.
            </p>
          </Reveal>
        </div>
      </section>

      <section id="eq" className="border-t border-[#2a2621] scroll-mt-16">
        <div className="mx-auto grid max-w-6xl items-start gap-12 px-6 py-16 lg:grid-cols-[1fr_1fr]">
          <Reveal>
            <SectionTitle
              title="Ten bands, per device, not one shared curve."
              copy="Your partner's headphones should not inherit your bass shelf. Every output carries its own parametric curve, saved with the device and with the scene."
            />
            <dl className="mt-8 divide-y divide-[#2a2621] border-y border-[#2a2621]">
              {[
                ['32 Hz – 16 kHz', 'Low shelf, eight peaking bands and a high shelf.'],
                ['±12 dB per band', 'Drag a fader and the curve redraws as you go.'],
                ['9 presets', 'Cinema, Gaming, Podcast, Night, Vinyl, Bass Boost, Vocal, Audiophile, Flat.'],
                ['Bypass per device', 'A/B the curve without losing it.'],
              ].map(([title, copy]) => (
                <div key={title} className="grid gap-1 py-3.5 sm:grid-cols-[150px_1fr] sm:gap-6">
                  <dt className="text-[12.5px] font-medium text-[#f1ece2]">{title}</dt>
                  <dd className="text-[12.5px] leading-relaxed text-[#9c958a]">{copy}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <Reveal delay={60}>
            <div className="panel rounded-[6px] p-5">
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-[11px] text-[#8b8578]">AirPods Max</div>
                  <div className="mt-0.5 text-[14px] font-medium text-[#f1ece2]">Cinema curve</div>
                </div>
                <span className="font-mono text-[10px] text-[var(--accent)]">active</span>
              </div>
              <div className="mt-5 border border-[#2a2621] bg-[#141210] p-3">
                <EqCurve gains={EQ_PRESETS[3].gains} height={104} />
                <div className="mt-2 flex justify-between font-mono text-[9px] text-[#6f6a60]">
                  {['32', '64', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'].map((b) => (
                    <span key={b}>{b}</span>
                  ))}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-1.5">
                {['Cinema', 'Gaming', 'Vocal', 'Bass Boost', 'Night', 'Podcast'].map((p, i) => (
                  <div
                    key={p}
                    className={cn(
                      'border px-2 py-1.5 text-center text-[11px]',
                      i === 0
                        ? 'border-[var(--accent)]/60 bg-[var(--accent)]/10 text-[#f1ece2]'
                        : 'border-[#2a2621] text-[#8b8578]',
                    )}
                  >
                    {p}
                  </div>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-4 gap-1.5">
                {[
                  ['Bass', '+6.0'],
                  ['Mid', '−0.5'],
                  ['Treble', '+2.0'],
                  ['Output', '−4.1'],
                ].map(([label, value]) => (
                  <div key={label} className="border border-[#2a2621] px-2 py-1.5">
                    <div className="text-[9.5px] text-[#6f6a60]">{label}</div>
                    <div className="font-mono text-[11px] text-[#c7c0b3]">{value}</div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="voice" className="border-t border-[#2a2621] scroll-mt-16">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <Reveal>
            <SectionTitle
              title="Change your voice in every app, without a virtual driver."
              copy="A granular pitch engine sits on your real microphone. Discord, Meet, Zoom, Twitch and games hear the processed signal with nothing else to configure."
            />
          </Reveal>
          <div className="mt-10 grid gap-10 md:grid-cols-[1fr_1fr] md:gap-16">
            <Reveal delay={40}>
              <div className="grid grid-cols-2 gap-x-8">
                {VOICE_PRESETS.map((preset) => (
                  <div key={preset.name} className="border-t border-[#2a2621] py-2.5">
                    <div className="text-[12.5px] text-[#ece7dd]">{preset.name}</div>
                    <div className="text-[11.5px] text-[#8b8578]">{preset.note}</div>
                  </div>
                ))}
              </div>
            </Reveal>
            <Reveal delay={80}>
              <p className="text-[13.5px] leading-[1.7] text-[#9c958a]">
                Pitch, formant, drive, tone and a dry/wet mix are separate controls, so you can land
                on a voice that is still yours and keep it. Noise suppression runs before the shaper,
                which means fans and keyboards are removed rather than amplified.
              </p>
              <p className="mt-5 text-[12.5px] leading-relaxed text-[#8b8578]">
                Works with Discord, Zoom, Google Meet, Twitch, OBS, Steam voice chat and anything
                else that reads a microphone.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section id="bridge" className="border-t border-[#2a2621] scroll-mt-16">
        <div className="mx-auto grid max-w-6xl items-start gap-12 px-6 py-16 lg:grid-cols-[1fr_1fr]">
          <Reveal>
            <SectionTitle
              title="Two computers, one pair of headphones."
              copy="Join a desktop and a laptop over local Wi-Fi, then blend their audio into the same headset — or split them into separate ears. A call on the left, music on the right."
            />
            <dl className="mt-8 divide-y divide-[#2a2621] border-y border-[#2a2621]">
              {[
                ['PIN pairing', 'Peers appear on the LAN; a four-digit code confirms the join.'],
                ['Ear separation', 'True left/right isolation per machine, not a mono fold-down.'],
                ['Two faders', 'Ride either machine without touching the other.'],
              ].map(([title, body]) => (
                <div key={title} className="grid gap-1 py-3.5 sm:grid-cols-[150px_1fr] sm:gap-6">
                  <dt className="text-[12.5px] font-medium text-[#f1ece2]">{title}</dt>
                  <dd className="text-[12.5px] leading-relaxed text-[#9c958a]">{body}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <Reveal delay={60}>
            <div className="panel rounded-[6px]">
              <div className="flex items-center justify-between border-b border-[#2a2621] px-4 py-2.5">
                <span className="text-[12px] text-[#c7c0b3]">Local bridge</span>
                <span className="font-mono text-[10px] text-[#8b8578]">PIN 4192</span>
              </div>
              <div className="divide-y divide-[#2a2621]">
                {[
                  { icon: Monitor, name: 'DESKTOP-STUDIO', role: 'this machine', level: 78 },
                  { icon: Headphones, name: 'ABDUR-LAPTOP', role: 'paired · 12 ms', level: 62 },
                ].map((peer) => (
                  <div key={peer.name} className="px-4 py-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <peer.icon size={13} className="text-[#7c766b]" />
                        <span className="text-[12.5px] text-[#ece7dd]">{peer.name}</span>
                      </div>
                      <span className="font-mono text-[10px] text-[#8b8578]">{peer.role}</span>
                    </div>
                    <div className="mt-2 h-[3px] bg-[#2a2621]">
                      <div className="h-full bg-[#ded7c9]" style={{ width: `${peer.level}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 divide-x divide-[#2a2621] border-t border-[#2a2621]">
                <div className="px-4 py-3">
                  <div className="font-mono text-[15px] text-[#f1ece2]">12 ms</div>
                  <div className="text-[11px] text-[#8b8578]">bridge latency</div>
                </div>
                <div className="px-4 py-3">
                  <div className="font-mono text-[15px] text-[#f1ece2]">L / R</div>
                  <div className="text-[11px] text-[#8b8578]">ear split</div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-[#2a2621]">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <Reveal>
            <SectionTitle
              title="Measured against the workarounds."
              copy="Software routing, the stock OS mixer, a virtual-cable stack, or a shelf of hardware."
            />
          </Reveal>
          <Reveal delay={60}>
            <div className="mt-8 overflow-x-auto border border-[#2a2621]">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-[#2a2621] bg-[#1b1916] text-[11px] text-[#8b8578]">
                    <th className="px-4 py-3 font-medium">Capability</th>
                    <th className="px-4 py-3 font-medium text-[var(--accent)]">Chorus</th>
                    <th className="px-4 py-3 font-medium">OS mixer</th>
                    <th className="px-4 py-3 font-medium">Virtual cables</th>
                    <th className="px-4 py-3 font-medium">Hardware splitter</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON.map((row) => (
                    <tr key={row.label} className="border-b border-[#24211c] last:border-0">
                      <td className="px-4 py-2.5 text-[12.5px] text-[#c7c0b3]">{row.label}</td>
                      <td className="border-l border-[#2a2621] px-4 py-2.5 text-[12.5px] text-[#f1ece2]">
                        {row.chorus}
                      </td>
                      <td className="px-4 py-2.5 text-[12.5px] text-[#8b8578]">{row.os}</td>
                      <td className="px-4 py-2.5 text-[12.5px] text-[#8b8578]">{row.vm}</td>
                      <td className="px-4 py-2.5 text-[12.5px] text-[#8b8578]">{row.hw}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="faq" className="border-t border-[#2a2621] scroll-mt-16">
        <div className="mx-auto max-w-4xl px-6 py-16">
          <Reveal>
            <SectionTitle title="Questions before you route." />
          </Reveal>
          <Reveal delay={40}>
            <div className="mt-8 divide-y divide-[#2a2621] border-y border-[#2a2621]">
              {FAQ.map((item, i) => (
                <div key={item.q}>
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left"
                  >
                    <span className="text-[13.5px] text-[#ece7dd]">{item.q}</span>
                    <ChevronDown
                      size={15}
                      className={cn(
                        'shrink-0 text-[#6f6a60] transition-transform duration-200',
                        openFaq === i && 'rotate-180',
                      )}
                    />
                  </button>
                  <div
                    className="grid overflow-hidden transition-all duration-200 ease-out"
                    style={{ gridTemplateRows: openFaq === i ? '1fr' : '0fr' }}
                  >
                    <div className="min-h-0">
                      <p className="max-w-2xl pb-4 text-[13px] leading-[1.7] text-[#9c958a]">{item.a}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-[#2a2621]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-12">
          <div>
            <h2 className="text-[22px] font-semibold  text-[#f1ece2]">
              The whole studio runs in this tab.
            </h2>
            <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-[#9c958a]">
              Open it, press play on the session loop, and every fader, EQ band and voice knob is
              live. No account, no key, nothing to unlock.
            </p>
          </div>
          <Btn size="lg" onClick={onLaunch}>
            Launch Chorus Studio
          </Btn>
        </div>
      </section>

      <footer className="border-t border-[#2a2621]">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-[12px] leading-relaxed text-[#8b8578]">
              Multi-device audio routing, per-device EQ and a live voice changer. Built for shared
              screens and one pair of ears that needs two channels.
            </p>
          </div>
          {[
            { title: 'Sections', links: [['Features', '#features'], ['Equalizer', '#eq'], ['Voice', '#voice'], ['Bridge', '#bridge'], ['Questions', '#faq']] },
            { title: 'Details', links: [['Latency sync', '#features'], ['10-band EQ', '#eq'], ['Voice presets', '#voice'], ['Profiles', '#features']] },
            { title: 'About', links: [['Browser studio', '#'], ['Windows build', '#'], ['No accounts', '#faq']] },
          ].map((col) => (
            <div key={col.title}>
              <div className="text-[12px] font-medium text-[#c7c0b3]">{col.title}</div>
              <ul className="mt-3 space-y-2">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <a href={href} className="text-[12.5px] text-[#8b8578] transition-colors hover:text-[#ece7dd]">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-[#2a2621]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-4 text-[11px] text-[#6f6a60]">
            <span>© {new Date().getFullYear()} Chorus Audio. An independent demo build.</span>
            <span className="font-mono">48 kHz · 24-bit</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

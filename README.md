# Chorus

**One screen. Everyone's ears.** Chorus is a multi-output audio router: it sends the same audio to every headphone, DAC, soundbar and HDMI sink at once, while each output keeps its own gain, pan, 10-band EQ and millisecond offset so nothing echoes behind the picture.

Runs as a web app and as a Windows desktop app (Vite + React + TypeScript, packaged with Electron).

**Download (Windows 10/11, x64):** [installer](https://github.com/abdurr1/chorus/releases/download/v1.0.0/Chorus-Setup-1.0.0.exe) · [portable .exe](https://github.com/abdurr1/chorus/releases/download/v1.0.0/Chorus-Portable-1.0.0.exe) — or see the [landing page](https://abdurr1.github.io/chorus/). Builds are unsigned, so SmartScreen warns once.

![Chorus landing page](docs/screenshots/01-landing.png)

## What it does

- **Up to 8 outputs at once** — Bluetooth, USB DACs, HDMI, 3.5 mm; each one independently enabled, muted, panned and gained.
- **Per-device 10-band EQ** — ±12 dB per band, with presets (Flat, Bass Boost, Vocal Clarity, Cinema, Gaming Footsteps, Podcast, Warm Vinyl, Night Mode, Audiophile) applied per output, not globally.
- **Millisecond sync offsets** — nudge each sink between 0 and 250 ms so two Bluetooth pairs stay with the picture.
- **Latency calibration** — plays a click, listens on the microphone and measures the real round-trip offset for that output instead of guessing.
- **Session recording** — records the mastered bus (post EQ, pan and voice) to a `.webm` clip.
- **Live voice rack** — granular pitch shift, formant and ring-mod on the mic source.
- **Profiles** — Movie Night, Late-Night Gaming, Focus Work, Party Mode and Two-Player Splitscreen, switchable from the keyboard, plus profile export/import.
- **Diagnostics** — engine sample rate, per-output state, graphs and CPU, with a copyable report.

### Mixer

Sources on the left with per-output A–F routing, master bus with spectrum and waveform on the right, and the live output strip underneath.

![Mixer](docs/screenshots/02-mixer.png)

### Equalizer

A separate 10-band curve for every output device, with presets and copy-to-all.

![Equalizer](docs/screenshots/03-equalizer.png)

### Devices

Every sink the operating system reports — enabled ones marked `routed`/`silent`, unused ones `idle`, plus hot-plug rescan, chip test and per-device calibrate.

![Devices](docs/screenshots/04-devices.png)

### Bridge

Blends a second computer into the same headphones. The pairing flow is currently a UI preview (no peer transport is wired yet) and says so; the card at the bottom covers routing other apps through Chorus with a virtual cable.

![Bridge](docs/screenshots/05-bridge.png)

## Running it

```bash
npm install
npm run dev        # http://127.0.0.1:5183
```

Desktop shell and installers:

```bash
npm run app        # build + run in Electron
npm run package:win   # NSIS installer + portable exe in release/
```

Credentials are never required and no audio leaves the machine.

## Keyboard

| Shortcut | Action |
| --- | --- |
| `Cmd/Ctrl + K` (or `/`) | Command palette |
| `Cmd/Ctrl + /` | Shortcut sheet |
| `Cmd/Ctrl + 1…5` | Recall profile 1–5 |
| `Ctrl + Alt + Space` | Transport (desktop only) |
| `Ctrl + Alt + M` | Mute master (desktop only) |
| `Ctrl + Alt + 1…5` | Recall profile while unfocused (desktop only) |
| `A`–`F` | Route the focused source to an output |

## How it works

`src/lib/audio.ts` owns a single `AudioContext` and builds one output graph per enabled device: source → gain → pan → EQ chain → delay → `setSinkId()`. The renderer holds the route state, the engine reconciles it on every change, and devices that vanish are torn down instead of leaking channels. All canvases share one 30 fps scheduler that parks itself when the tab is hidden or the panel is offscreen; the ambient background animation pauses whenever transport is running.

## Known limits

- **Per-app capture** is not isolated — Web Audio can only take a system loopback source, so pulling one process (Spotify, a game) needs WASAPI process loopback.
- **Bridge** is a labelled preview; there is no peer transport yet.
- **Windows builds are unsigned** and there is no auto-update feed, so SmartScreen will warn on first run.
- Bluetooth sinks still carry their own codec latency; Chorus aligns what it can measure, not what the headset adds downstream.

## License

MIT

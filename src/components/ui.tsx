import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { engine } from '../lib/audio'

export const cn = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(' ')

/* ----------------------------------------------------------------- toasts */

type Tone = 'info' | 'ok' | 'warn'
type Toast = { id: number; text: string; tone: Tone }
let toasts: Toast[] = []
const toastListeners = new Set<() => void>()
let toastId = 0

export function notify(text: string, tone: Tone = 'info') {
  const id = ++toastId
  toasts = [...toasts, { id, text, tone }].slice(-3)
  toastListeners.forEach((l) => l())
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id)
    toastListeners.forEach((l) => l())
  }, 4200)
}

const subscribeToasts = (fn: () => void) => {
  toastListeners.add(fn)
  return () => toastListeners.delete(fn)
}
const getToasts = () => toasts

export function Toaster() {
  const items = useSyncExternalStore(subscribeToasts, getToasts, getToasts)
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 left-1/2 z-[100] flex -translate-x-1/2 flex-col gap-2"
    >
      {items.map((t) => (
        <div
          key={t.id}
          className={cn(
            'toast-in glass-strong flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[12.5px] text-[#ece7dd]',
            t.tone === 'warn' && 'border-amber-400/40 text-amber-100',
            t.tone === 'ok' && 'border-emerald-400/40 text-emerald-100',
          )}
        >
          <span
            className="inline-block size-1.5 rounded-full"
            style={{
              background:
                t.tone === 'warn' ? '#fbbf24' : t.tone === 'ok' ? '#34d399' : 'var(--accent)',
            }}
          />
          {t.text}
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ atoms */

export function Badge({
  children,
  className,
  dot,
}: {
  children: ReactNode
  className?: string
  dot?: boolean
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-[3px] border border-[#332e27] bg-[#211e1a] px-2 py-1 text-[11px] font-medium text-[#c7c0b3]',
        className,
      )}
    >
      {dot && <span className="inline-flex size-1.5 rounded-full bg-emerald-400" />}
      {children}
    </span>
  )
}

type BtnProps = {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'outline' | 'soft'
  size?: 'sm' | 'md' | 'lg'
  className?: string
  icon?: ReactNode
  disabled?: boolean
  title?: string
  type?: 'button' | 'submit'
}

export function Btn({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  className,
  icon,
  disabled,
  title,
  type = 'button',
}: BtnProps) {
  const sizes = {
    sm: 'h-8 px-3 text-[12px] rounded-[3px] gap-1.5',
    md: 'h-9 px-4 text-[13px] rounded-[4px] gap-2',
    lg: 'h-11 px-5 text-[14px] rounded-[4px] gap-2',
  }[size]
  const variants = {
    primary:
      'bg-[var(--accent)] text-[#17140f] hover:brightness-110 hover:shadow-[0_8px_26px_-10px_var(--accent)] border border-transparent',
    ghost: 'text-white/70 hover:text-white hover:bg-white/[0.06] border border-transparent',
    outline:
      'text-white/85 border border-white/15 bg-transparent hover:bg-white/[0.05] hover:border-white/25',
    soft: 'text-white/80 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08]',
  }[variant]
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-px active:translate-y-0 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40',
        sizes,
        variants,
        className,
      )}
    >
      {icon}
      {children}
    </button>
  )
}

export function Toggle({
  on,
  onChange,
  label,
  small,
}: {
  on: boolean
  onChange: (v: boolean) => void
  label?: string
  small?: boolean
}) {
  return (
    <button
      onClick={() => onChange(!on)}
      aria-pressed={on}
      aria-label={label ?? 'toggle'}
      className={cn(
        'relative shrink-0 overflow-hidden rounded-full border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
        small ? 'h-5 w-9' : 'h-6 w-11',
        on
          ? 'border-[var(--accent)] bg-[var(--accent)]'
          : 'border-white/10 bg-white/[0.07] hover:bg-white/[0.12]',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 rounded-full bg-[#17140f] shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-all duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)]',
          small ? 'size-4' : 'size-5',
          on ? (small ? 'left-[18px]' : 'left-[22px]') : 'left-0.5',
        )}
      />
    </button>
  )
}

export function Field({
  label,
  value,
  unit,
  children,
  hint,
}: {
  label: string
  value?: string | number
  unit?: string
  children: ReactNode
  hint?: string
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[11px] font-medium   text-white/40">
          {label}
        </span>
        {value !== undefined && (
          <span className="tabular text-[12px] font-semibold text-white/80">
            {value}
            {unit && <span className="ml-0.5 text-white/40">{unit}</span>}
          </span>
        )}
      </div>
      {children}
      {hint && <p className="text-[11px] text-white/30">{hint}</p>}
    </div>
  )
}

export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  className,
  ariaLabel,
}: {
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (v: number) => void
  className?: string
  ariaLabel?: string
}) {
  return (
    <input
      type="range"
      aria-label={ariaLabel}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={cn('h-4 w-full', className)}
      style={{
        backgroundImage: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${((value - min) / (max - min)) * 100}%, transparent ${((value - min) / (max - min)) * 100}%)`,
        backgroundSize: '100% 4px',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center',
      }}
    />
  )
}

/* vertical fader used by the EQ */
export function Fader({
  value,
  min,
  max,
  step = 0.5,
  onChange,
  height = 150,
  accent,
}: {
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  height?: number
  accent?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  const update = (clientY: number) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const ratio = 1 - Math.min(1, Math.max(0, (clientY - rect.top) / rect.height))
    const raw = min + ratio * (max - min)
    onChange(Math.round(raw / step) * step)
  }

  const pct = (value - min) / (max - min)

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      onPointerDown={(e) => {
        dragging.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
        update(e.clientY)
      }}
      onPointerMove={(e) => dragging.current && update(e.clientY)}
      onPointerUp={(e) => {
        dragging.current = false
        e.currentTarget.releasePointerCapture(e.pointerId)
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp') onChange(Math.min(max, value + step))
        if (e.key === 'ArrowDown') onChange(Math.max(min, value - step))
      }}
      onDoubleClick={() => onChange(0)}
      className="group relative flex w-full cursor-pointer touch-none justify-center"
      style={{ height }}
    >
      <div className="relative w-[3px] rounded-full bg-white/10">
        <div
          className="absolute bottom-1/2 left-0 w-full rounded-full opacity-70"
          style={{
            height: `${Math.abs(pct - 0.5) * 100}%`,
            top: pct > 0.5 ? `${(1 - pct) * 100}%` : '50%',
            background: accent ?? 'var(--accent)',
          }}
        />
        <div
          className="absolute left-1/2 h-[13px] w-[20px] -translate-x-1/2 -translate-y-1/2 rounded-[2px] border border-black/50 bg-[#ded7c9] shadow-md transition-transform group-hover:scale-110"
          style={{ top: `${(1 - pct) * 100}%` }}
        >
          <span className="absolute inset-x-1 top-1/2 h-px -translate-y-1/2 bg-black/25" />
        </div>
      </div>
    </div>
  )
}

/* rotary knob, drag vertically */
export function Knob({
  value,
  min,
  max,
  onChange,
  label,
  unit = '',
  size = 58,
}: {
  value: number
  min: number
  max: number
  onChange: (v: number) => void
  label: string
  unit?: string
  size?: number
}) {
  const ref = useRef<{ y: number; v: number } | null>(null)
  const pct = (value - min) / (max - min)
  const angle = -135 + pct * 270
  const r = size / 2 - 5
  const circ = 2 * Math.PI * r
  const arc = (270 / 360) * circ

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <div
        className="relative cursor-ns-resize touch-none"
        style={{ width: size, height: size }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          ref.current = { y: e.clientY, v: value }
        }}
        onPointerMove={(e) => {
          if (!ref.current) return
          const delta = (ref.current.y - e.clientY) / 120
          const next = Math.min(max, Math.max(min, ref.current.v + delta * (max - min)))
          onChange(Math.round(next * 10) / 10)
        }}
        onPointerUp={() => (ref.current = null)}
        onDoubleClick={() => onChange(0)}
        title={`${label}: ${value}${unit}`}
      >
        <svg width={size} height={size} className="-rotate-[135deg]">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="3"
            strokeDasharray={`${arc} ${circ}`}
            strokeLinecap="round"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
            strokeDasharray={`${arc * pct} ${circ}`}
            strokeLinecap="round"
          />
        </svg>
        <div
          className="absolute left-1/2 top-1/2 h-[42%] w-[2px] origin-bottom -translate-x-1/2 rounded bg-white"
          style={{
            transform: `translate(-50%, -100%) rotate(${angle + 180}deg)`,
            transformOrigin: 'bottom center',
          }}
        />
        <div className="absolute inset-0 rounded-full border border-white/10 bg-white/[0.02]" />
        <div className="absolute inset-[14%] rounded-full bg-white/[0.03]" />
      </div>
      <div className="text-center">
        <div className="text-[10px] font-semibold   text-white/40">
          {label}
        </div>
        <div className="tabular text-[11px] text-white/80">
          {value > 0 && min < 0 ? '+' : ''}
          {value}
          {unit}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ meters */

/* ----------------------------------------------------------------- frames
   One requestAnimationFrame for the whole app, capped at 30 fps and skipped
   while the window is hidden. Seven independent loops reading analysers was
   the most expensive thing in a realtime audio app. */

type FrameFn = () => void
const frameSubscribers = new Set<FrameFn>()
let frameHandle = 0
let lastFrame = 0
const FRAME_MS = 1000 / 30

function pump(now: number) {
  frameHandle = requestAnimationFrame(pump)
  if (now - lastFrame < FRAME_MS) return
  lastFrame = now
  if (document.hidden) return
  frameSubscribers.forEach((fn) => fn())
}

function subscribeFrame(fn: FrameFn) {
  frameSubscribers.add(fn)
  if (!frameHandle) {
    lastFrame = 0
    frameHandle = requestAnimationFrame(pump)
  }
  return () => {
    frameSubscribers.delete(fn)
    if (!frameSubscribers.size && frameHandle) {
      cancelAnimationFrame(frameHandle)
      frameHandle = 0
    }
  }
}

/** Canvas drawing that stops entirely when the canvas is scrolled out of view. */
function useCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef(draw)
  drawRef.current = draw
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let visible = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
      },
      { rootMargin: '120px' },
    )
    observer.observe(canvas)
    const stop = subscribeFrame(() => {
      if (!visible) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr)
        canvas.height = Math.floor(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      drawRef.current(ctx, w, h)
    })
    return () => {
      observer.disconnect()
      stop()
    }
  }, [])
  return ref
}

export function LevelMeter({
  deviceId,
  bars = 14,
  className,
}: {
  deviceId: string
  bars?: number
  className?: string
}) {
  const levels = useRef<number[]>(new Array(bars).fill(0))
  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const analyser = engine.analyserFor(deviceId)
    let level = 0
    if (analyser) {
      const data = new Float32Array(analyser.fftSize)
      analyser.getFloatTimeDomainData(data)
      let sum = 0
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i]
      level = Math.sqrt(sum / data.length)
    }
    const normalized = Math.min(1, level * 3.4)
    const arr = levels.current
    arr.push(normalized)
    arr.shift()
    const barW = (w - (bars - 1) * 2) / bars
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e8a33d'
    for (let i = 0; i < bars; i++) {
      const v = arr[arr.length - 1 - i] ?? 0
      const x = w - barW - i * (barW + 2)
      const bh = Math.max(2, v * h)
      ctx.fillStyle = i === 0 ? accent : i < bars * 0.72 ? `${accent}bb` : `${accent}55`
      ctx.beginPath()
      ctx.roundRect(x, (h - bh) / 2, barW, bh, 1)
      ctx.fill()
    }
  }
  const ref = useCanvas(draw)
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`Output level meter for ${deviceId}`}
      className={cn('block', className)}
    />
  )
}

export function Spectrum({ className, bars = 64 }: { className?: string; bars?: number }) {
  const smooth = useRef<number[]>(new Array(bars).fill(0))
  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e8a33d'
    const analyser = engine.spectrum()
    const values = smooth.current
    if (analyser) {
      const data = new Uint8Array(analyser.frequencyBinCount)
      analyser.getByteFrequencyData(data)
      for (let i = 0; i < bars; i++) {
        const idx = Math.floor(Math.pow(i / bars, 1.9) * (data.length * 0.7))
        const target = data[idx] / 255
        values[i] = Math.max(target, values[i] * 0.86)
      }
    } else {
      for (let i = 0; i < bars; i++) values[i] = 0
    }
    const gap = 2
    const bw = (w - gap * (bars - 1)) / bars
    const grad = ctx.createLinearGradient(0, h, 0, 0)
    grad.addColorStop(0, `${accent}55`)
    grad.addColorStop(0.6, accent)
    grad.addColorStop(1, accent)
    ctx.fillStyle = grad
    for (let i = 0; i < bars; i++) {
      const bh = Math.max(2, values[i] * h * 0.94)
      ctx.beginPath()
      ctx.roundRect(i * (bw + gap), h - bh, bw, bh, [2, 2, 0, 0])
      ctx.fill()
    }
  }
  const ref = useCanvas(draw)
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="Master spectrum analyser"
      className={cn('block h-full w-full', className)}
    />
  )
}

export function EqCurve({
  gains,
  className,
  stroke = 'var(--accent)',
  height = 56,
  filled = true,
}: {
  gains: number[]
  className?: string
  stroke?: string
  height?: number
  filled?: boolean
}) {
  const w = 220
  const h = height
  const minDb = -12
  const maxDb = 12
  const points = gains.map((g, i) => {
    const x = (i / (gains.length - 1)) * w
    const y = h - ((g - minDb) / (maxDb - minDb)) * h
    return [x, y] as const
  })
  let d = `M ${points[0][0]} ${points[0][1]}`
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]
    const [x1, y1] = points[i]
    const cx = (x0 + x1) / 2
    d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`
  }
  const id = `eqf-${Math.abs(gains.reduce((a, b) => a * 7 + b, 3)) | 0}`
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className={cn('w-full', className)}
      style={{ height }}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.35" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1="0" y1={h / 2} x2={w} y2={h / 2} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 4" />
      {filled && <path d={`${d} L ${w} ${h} L 0 ${h} Z`} fill={`url(#${id})`} />}
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function SectionTitle({
  title,
  copy,
  center,
}: {
  title: ReactNode
  copy?: string
  center?: boolean
}) {
  return (
    <div className={cn('max-w-2xl', center && 'mx-auto')}>
      <h2 className="text-balance text-[clamp(1.8rem,3.4vw,2.6rem)] font-semibold leading-[1.1]  text-[#f1ece2]">
        {title}
      </h2>
      {copy && <p className="mt-4 max-w-xl text-[14.5px] leading-[1.65] text-[#9c958a]">{copy}</p>}
    </div>
  )
}

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div
      ref={ref}
      className={cn(
        'transition-all duration-[900ms] ease-out',
        shown ? 'translate-y-0 opacity-100 blur-0' : 'translate-y-6 opacity-0 blur-[2px]',
        className,
      )}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  )
}

export function Waveform({
  buffer,
  progress = 0,
  className,
}: {
  buffer: AudioBuffer | null
  progress?: number
  className?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const peaksRef = useRef<number[] | null>(null)
  const bufferKey = buffer ? `${buffer.length}-${buffer.sampleRate}` : null

  useEffect(() => {
    if (!buffer) {
      peaksRef.current = null
      return
    }
    const ch = buffer.getChannelData(0)
    const bars = 160
    const step = Math.floor(ch.length / bars)
    const peaks: number[] = new Array(bars).fill(0)
    for (let i = 0; i < bars; i++) {
      let max = 0
      const start = i * step
      const end = Math.min(start + step, ch.length)
      for (let j = start; j < end; j++) {
        const v = Math.abs(ch[j])
        if (v > max) max = v
      }
      peaks[i] = max
    }
    peaksRef.current = peaks
  }, [bufferKey])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let visible = true
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    observer.observe(canvas)
    const stop = subscribeFrame(() => {
      if (!visible) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const dpr = window.devicePixelRatio || 1
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      ctx.clearRect(0, 0, w, h)
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e8a33d'
      const peaks = peaksRef.current
      if (!peaks) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)'
        ctx.fillRect(0, h / 2 - 0.5, w, 1)
        return
      }
      const barW = w / peaks.length
      for (let i = 0; i < peaks.length; i++) {
        const v = peaks[i]
        const bh = Math.max(1, v * h * 0.9)
        const x = i * barW
        const played = i / peaks.length < progress
        ctx.fillStyle = played ? accent : `${accent}55`
        ctx.fillRect(x, (h - bh) / 2, Math.max(1, barW - 1), bh)
      }
      if (progress > 0 && progress < 1) {
        const px = progress * w
        ctx.fillStyle = 'rgba(255,255,255,0.9)'
        ctx.fillRect(px - 0.5, 0, 1, h)
      }
    })
    return () => {
      observer.disconnect()
      stop()
    }
  }, [progress])

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Waveform of the audio being routed"
      className={cn('block h-full w-full', className)}
    />
  )
}

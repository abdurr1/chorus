#!/usr/bin/env node
// Renders the Chorus mark (rounded tile + three signal arcs) to build/icon.png at
// 512x512. electron-builder derives the .ico for the exe and installers from it.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const OUT = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'build')
const SIZE = 512
const DESIGN = 256 // the mark is drawn in a 256-unit square
const SS = 3 // samples per axis per pixel

const hex = (h) => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
]
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

function sdRoundRect(x, y, cx, cy, hw, hh, r) {
  const qx = Math.abs(x - cx) - (hw - r)
  const qy = Math.abs(y - cy) - (hh - r)
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
}

const TOP = hex('#132036')
const BOTTOM = hex('#05070d')
const GLOW = hex('#123744')
const ARCS = [
  [52, hex('#5eead4')],
  [88, hex('#67e8f9')],
  [124, hex('#a78bfa')],
]
const DOT = hex('#e6fffb')

/** Colour at a design-space point; returns [r,g,b,a] in 0..1 (alpha composited). */
function sample(u, v) {
  let r = 0
  let g = 0
  let b = 0
  let a = 0

  if (sdRoundRect(u, v, 128, 128, 121, 121, 58) <= 0) {
    let c = mix(TOP, BOTTOM, Math.min(1, Math.max(0, (v - 6) / 244)))
    const glow = Math.max(0, 1 - Math.hypot(u - 84, v - 128) / 190)
    c = mix(c, GLOW, glow * 0.85)
    // subtle top sheen
    const sheen = Math.max(0, 1 - Math.abs(v - 8) / 90) * 0.06
    r = Math.min(1, c[0] + sheen)
    g = Math.min(1, c[1] + sheen)
    b = Math.min(1, c[2] + sheen)
    a = 1
  }

  const dx = u - 84
  const dy = v - 128
  const radius = Math.hypot(dx, dy)
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI

  const put = (c, alpha) => {
    if (alpha <= 0) return
    r = c[0] * alpha + r * (1 - alpha) * a
    g = c[1] * alpha + g * (1 - alpha) * a
    b = c[2] * alpha + b * (1 - alpha) * a
    a = alpha + a * (1 - alpha)
  }

  if (radius <= 17) put(DOT, 1)

  for (const [ring, color] of ARCS) {
    if (Math.abs(radius - ring) <= 9 && Math.abs(angle) <= 61) {
      // fade the arc ends slightly for a softer cap
      const edge = Math.min(1, (61 - Math.abs(angle)) / 6)
      put(color, 0.55 + 0.45 * edge)
    }
  }

  return [r, g, b, a]
}

function rgba() {
  const pixels = new Float32Array(SIZE * SIZE * 4)
  const scale = DESIGN / SIZE
  const n = SS * SS
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = sample((x + (sx + 0.5) / SS) * scale, (y + (sy + 0.5) / SS) * scale)
          r += c[0] * c[3]
          g += c[1] * c[3]
          b += c[2] * c[3]
          a += c[3]
        }
      }
      const i = (y * SIZE + x) * 4
      if (a > 0) {
        pixels[i] = r / a
        pixels[i + 1] = g / a
        pixels[i + 2] = b / a
      }
      pixels[i + 3] = a / n
    }
  }
  return pixels
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[i] = c
  }
  return table
})()

function crc32(buf) {
  let c = -1
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

function png() {
  const pixels = rgba()
  const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1))
  for (let y = 0; y < SIZE; y++) {
    const row = y * (SIZE * 4 + 1)
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4
      const o = row + 1 + x * 4
      for (let k = 0; k < 4; k++) {
        raw[o + k] = Math.round(Math.min(1, Math.max(0, pixels[i + k])) * 255)
      }
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(SIZE, 0)
  ihdr.writeUInt32BE(SIZE, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

fs.mkdirSync(OUT, { recursive: true })
const file = path.join(OUT, 'icon.png')
fs.writeFileSync(file, png())
console.log(`icon.png ${SIZE}x${SIZE}, ${fs.statSync(file).size} bytes`)

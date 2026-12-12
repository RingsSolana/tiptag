// Hermes has no WebAssembly, so SPR's hasher is the native Poseidon module, or poseidon-lite (slow) without it.
import { requireOptionalNativeModule } from 'expo-modules-core'

const native = requireOptionalNativeModule('TiptagPoseidon')

// Literal requires so Metro bundles the tables; each one loads on first use.
const tables = {
  1: () => require('poseidon-lite/constants/1'),
  2: () => require('poseidon-lite/constants/2'),
  3: () => require('poseidon-lite/constants/3'),
  4: () => require('poseidon-lite/constants/4'),
  5: () => require('poseidon-lite/constants/5'),
  6: () => require('poseidon-lite/constants/6'),
  7: () => require('poseidon-lite/constants/7'),
  8: () => require('poseidon-lite/constants/8'),
  9: () => require('poseidon-lite/constants/9'),
  10: () => require('poseidon-lite/constants/10'),
  11: () => require('poseidon-lite/constants/11'),
  12: () => require('poseidon-lite/constants/12'),
  13: () => require('poseidon-lite/constants/13'),
  14: () => require('poseidon-lite/constants/14'),
  15: () => require('poseidon-lite/constants/15'),
  16: () => require('poseidon-lite/constants/16'),
}
const loaded = new Set()

function nativeHash(inputs) {
  if (!loaded.has(inputs.length)) {
    const table = tables[inputs.length]
    if (!table) {
      throw new Error(`poseidon: no hasher for ${inputs.length} inputs`)
    }
    const { C, M } = table().default
    native.load(inputs.length, C, M)
    loaded.add(inputs.length)
  }
  const hex = native.hash(inputs.map(String))
  const bytes = new Uint8Array(32)
  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

function toBytes32(value) {
  const bytes = new Uint8Array(32)
  for (let i = 31; i >= 0; i--) {
    bytes[i] = Number(value & 0xffn)
    value >>= 8n
  }
  return bytes
}

function liteHash(inputs) {
  // Lazy, so its tables only load without the native module.
  const poseidon = require('poseidon-lite')
  const hash = poseidon[`poseidon${inputs.length}`]
  if (!hash) {
    throw new Error(`poseidon: no hasher for ${inputs.length} inputs`)
  }
  return toBytes32(hash(inputs.map((input) => BigInt(input))))
}

// Syncs hash the same inputs many times. Some inputs are secret, so the cache empties after 30 s idle.
const IDLE_MS = 30_000
const recent = new Map()
let lastUse = 0
let sweeping = false

function sweep() {
  const idle = Date.now() - lastUse
  if (idle >= IDLE_MS) {
    recent.clear()
    sweeping = false
  } else {
    setTimeout(sweep, IDLE_MS - idle)
  }
}

function remembered(inputs, hash) {
  lastUse = Date.now()
  if (!sweeping) {
    sweeping = true
    setTimeout(sweep, IDLE_MS)
  }
  const key = inputs.join(',')
  let bytes = recent.get(key)
  if (!bytes) {
    bytes = hash(inputs)
    if (recent.size >= 4096) {
      recent.clear()
    }
    recent.set(key, bytes)
  }
  // SPR zeroes some of the results it gets.
  return bytes.slice()
}

const hashWith = native ? nativeHash : liteHash

const hasher = {
  poseidonHash: (inputs) => remembered(inputs, hashWith),
}

export const WasmFactory = {
  async loadHasher() {
    return hasher
  },
  resetModule() {},
}

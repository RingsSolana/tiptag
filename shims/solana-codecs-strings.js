// Base58 and base64 without BigInt or per-character arrays, both slow on Hermes. Odd input goes to the stock codecs.
import { combineCodec, createDecoder, createEncoder } from '@solana/codecs-core'
import * as stock from '@solana/codecs-strings'

/* eslint-disable import/export -- overrides the base58 and base64 codecs */
export * from '@solana/codecs-strings'

const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const BASE58_VALUES = lookup(BASE58)
const BASE64_VALUES = lookup(BASE64)

const stock58 = { decoder: stock.getBase58Decoder(), encoder: stock.getBase58Encoder() }
const stock64 = { decoder: stock.getBase64Decoder(), encoder: stock.getBase64Encoder() }

// The same mints and signatures get decoded over and over during a sync.
const cache = new Map()

function lookup(alphabet) {
  const values = new Int8Array(128).fill(-1)
  for (let i = 0; i < alphabet.length; i++) values[alphabet.charCodeAt(i)] = i
  return values
}

function base58ToBytes(text) {
  if (typeof text !== 'string') return undefined
  const cached = cache.get(text)
  if (cached) return cached

  let zeros = 0
  while (text[zeros] === '1') zeros++
  // log(58) / log(256), rounded up
  const size = Math.floor(((text.length - zeros) * 733) / 1000) + 1
  const number = new Uint8Array(size)
  let length = 0
  for (let i = zeros; i < text.length; i++) {
    const code = text.charCodeAt(i)
    let carry = code < 128 ? BASE58_VALUES[code] : -1
    if (carry < 0) return undefined
    let j = 0
    for (let k = size - 1; (carry || j < length) && k >= 0; k--, j++) {
      carry += 58 * number[k]
      number[k] = carry & 0xff
      carry >>= 8
    }
    length = j
  }
  let start = size - length
  while (start < size && number[start] === 0) start++
  const bytes = new Uint8Array(zeros + size - start)
  bytes.set(number.subarray(start), zeros)

  if (text.length <= 88) {
    if (cache.size >= 1000) cache.clear()
    cache.set(text, bytes)
  }
  return bytes
}

function bytesToBase58(bytes) {
  let zeros = 0
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++
  // log(256) / log(58), rounded up
  const size = Math.floor(((bytes.length - zeros) * 138) / 100) + 1
  const digits = new Uint8Array(size)
  let length = 0
  for (let i = zeros; i < bytes.length; i++) {
    let carry = bytes[i]
    let j = 0
    for (let k = size - 1; (carry || j < length) && k >= 0; k--, j++) {
      carry += 256 * digits[k]
      digits[k] = carry % 58
      carry = Math.floor(carry / 58)
    }
    length = j
  }
  let start = size - length
  while (start < size && digits[start] === 0) start++
  let text = '1'.repeat(zeros)
  for (; start < size; start++) text += BASE58[digits[start]]
  return text
}

function base64ToBytes(text) {
  if (typeof text !== 'string') return undefined
  const bytes = new Uint8Array(Math.floor((text.length * 6) / 8))
  let buffer = 0
  let bits = 0
  let length = 0
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    // The stock codec skips '=' wherever it is.
    if (code === 61) continue
    const value = code < 128 ? BASE64_VALUES[code] : -1
    if (value < 0) return undefined
    buffer = ((buffer << 6) | value) & 0xffff
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes[length++] = buffer >> bits
    }
  }
  return bytes.subarray(0, length)
}

function bytesToBase64(bytes) {
  let text = ''
  let i = 0
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2]
    text += BASE64[n >> 18] + BASE64[(n >> 12) & 63] + BASE64[(n >> 6) & 63] + BASE64[n & 63]
  }
  const rest = bytes.length - i
  if (rest) {
    const n = (bytes[i] << 16) | (rest === 2 ? bytes[i + 1] << 8 : 0)
    text += BASE64[n >> 18] + BASE64[(n >> 12) & 63] + (rest === 2 ? BASE64[(n >> 6) & 63] + '=' : '==')
  }
  return text
}

export const getBase58Encoder = () =>
  createEncoder({
    getSizeFromValue: (value) => base58ToBytes(value)?.length ?? stock58.encoder.getSizeFromValue(value),
    write(value, target, offset) {
      const bytes = base58ToBytes(value)
      if (!bytes) return stock58.encoder.write(value, target, offset)
      target.set(bytes, offset)
      return offset + bytes.length
    },
  })

export const getBase58Decoder = () =>
  createDecoder({
    read(bytes, offset) {
      if (!(bytes instanceof Uint8Array)) return stock58.decoder.read(bytes, offset)
      return [bytesToBase58(bytes.subarray(offset)), bytes.length]
    },
  })

export const getBase64Encoder = () =>
  createEncoder({
    getSizeFromValue: stock64.encoder.getSizeFromValue,
    write(value, target, offset) {
      const bytes = base64ToBytes(value)
      if (!bytes) return stock64.encoder.write(value, target, offset)
      target.set(bytes, offset)
      return offset + bytes.length
    },
  })

export const getBase64Decoder = () =>
  createDecoder({
    read(bytes, offset) {
      if (!(bytes instanceof Uint8Array)) return stock64.decoder.read(bytes, offset)
      return [bytesToBase64(bytes.subarray(offset)), bytes.length]
    },
  })

export const getBase58Codec = () => combineCodec(getBase58Encoder(), getBase58Decoder())
export const getBase64Codec = () => combineCodec(getBase64Encoder(), getBase64Decoder())

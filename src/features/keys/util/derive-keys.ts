import { hkdf } from '@noble/hashes/hkdf.js'
import { sha256 } from '@noble/hashes/sha2.js'

const utf8 = (text: string) => new TextEncoder().encode(text)

export function deriveRoot(wallet: string, signature: Uint8Array) {
  return hkdf(sha256, signature, utf8('rings/root/v1'), utf8(wallet), 32)
}

function expand(root: Uint8Array, info: string) {
  return hkdf(sha256, root, undefined, utf8(info), 32)
}

// The account behind the wallet's private balance on rings.run.
export function ringsAccountSeed(root: Uint8Array) {
  return expand(root, 'rings/account/v1')
}

export function tagSeed(root: Uint8Array, index: number) {
  return expand(root, `rings/tiptag/tag/${index}/v1`)
}

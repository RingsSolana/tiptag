import { ShieldedAddress, ShieldedKeypair, SigningKey, type Bytes32 } from '@heliuslabs/spr'
import { ed25519 } from '@noble/curves/ed25519.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from '@noble/hashes/utils.js'
import { address, getBase58Decoder, getBase58Encoder, type Address } from '@solana/kit'

type Derived = { account?: Address; keypair?: ShieldedKeypair; privateAddress?: ShieldedAddress }

// Derivation is slow and screens ask for it on every render, so cache per seed (by its hash).
const derived = new Map<string, Derived>()

function derivedFrom(seed: Uint8Array) {
  const id = bytesToHex(sha256(seed))
  let entry = derived.get(id)
  if (!entry) {
    entry = {}
    derived.set(id, entry)
  }
  return entry
}

export function shieldedKeypair(seed: Uint8Array) {
  const entry = derivedFrom(seed)
  entry.keypair ??= ShieldedKeypair.fromKeypair(SigningKey.fromEd25519Bytes(seed.slice() as Bytes32))
  return entry.keypair
}

export function shieldedAddressOf(seed: Uint8Array) {
  const entry = derivedFrom(seed)
  entry.privateAddress ??= shieldedKeypair(seed).shieldedAddress()
  return entry.privateAddress
}

// The public account that signs for (and pays the fees of) everything this seed spends.
export function accountAddress(seed: Uint8Array) {
  const entry = derivedFrom(seed)
  entry.account ??= address(getBase58Decoder().decode(ed25519.getPublicKey(seed)))
  return entry.account
}

export function privateAddressOf(seed: Uint8Array) {
  return getBase58Decoder().decode(shieldedAddressOf(seed).toBytes())
}

export function forgetDerivedKeys() {
  derived.clear()
}

export function parsePrivateAddress(value: string) {
  return ShieldedAddress.fromBytes(new Uint8Array(getBase58Encoder().encode(value)))
}

// Deposits and transfers to a private address publish its view tag, which is the account key.
export function feeAccountOf(privateAddress: ShieldedAddress) {
  return address(getBase58Decoder().decode(privateAddress.confidentialViewTag()))
}

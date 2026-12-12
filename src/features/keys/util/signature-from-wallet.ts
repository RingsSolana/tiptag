import { ed25519 } from '@noble/curves/ed25519.js'
import { getAddressEncoder, type Address } from '@solana/kit'

// Some wallets return the bare signature, others message + signature. Either way it must verify with the wallet's key.
export function signatureFromWallet(signed: Uint8Array, message: Uint8Array, wallet: Address) {
  const publicKey = getAddressEncoder().encode(wallet) as Uint8Array
  const candidates = [signed.slice(0, 64), signed.slice(-64)]

  for (const signature of candidates) {
    if (signature.length === 64 && ed25519.verify(signature, message, publicKey)) {
      return signature
    }
  }

  throw new Error('The wallet returned a signature that does not match this account.')
}

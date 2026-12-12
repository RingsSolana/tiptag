// Ed25519 keys/signing and X25519 through OpenSSL; noble's BigInt math is slow on Hermes. Verify stays on noble.
import { ed25519 as nobleEd25519, x25519 as nobleX25519 } from '@noble/curves/ed25519.js'
import { createPrivateKey, createPublicKey, Ed } from 'react-native-quick-crypto'

/* eslint-disable import/export -- overrides ed25519 and x25519 */
export * from '@noble/curves/ed25519.js'

const agreement = new Ed('x25519', {})
const signer = new Ed('ed25519', {})
const basePoint = new Uint8Array(32)
basePoint[0] = 9

const isBytes = (value) => value instanceof Uint8Array
const isSeed = (value) => isBytes(value) && value.length === 32

export const ed25519 = {
  ...nobleEd25519,
  getPublicKey(secretKey) {
    if (!isSeed(secretKey)) {
      return nobleEd25519.getPublicKey(secretKey)
    }
    const key = createPrivateKey({ asymmetricKeyType: 'ed25519', format: 'raw-private', key: secretKey })
    return new Uint8Array(createPublicKey(key).export({ format: 'raw-public' }))
  },
  sign(message, secretKey, options) {
    if (options !== undefined || !isBytes(message) || !isSeed(secretKey)) {
      return nobleEd25519.sign(message, secretKey, options)
    }
    return new Uint8Array(signer.signSync(message, secretKey))
  },
}

export const x25519 = {
  ...nobleX25519,
  getPublicKey(secretKey) {
    if (!isBytes(secretKey)) {
      return nobleX25519.getPublicKey(secretKey)
    }
    return new Uint8Array(agreement.getSharedSecret(secretKey, basePoint))
  },
  getSharedSecret(secretKey, publicKey) {
    if (!isBytes(secretKey) || !isBytes(publicKey)) {
      return nobleX25519.getSharedSecret(secretKey, publicKey)
    }
    return new Uint8Array(agreement.getSharedSecret(secretKey, publicKey))
  },
}

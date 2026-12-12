// polyfill.js
import { install } from 'react-native-quick-crypto'

install()

// React Native's Response has no body stream, and SPR reads the prover's decrypted replies through one.
if (typeof Response !== 'undefined' && !('body' in Response.prototype)) {
  Object.defineProperty(Response.prototype, 'body', {
    configurable: true,
    get() {
      if (this._noBody) {
        return null
      }
      const source = this._bodyArrayBuffer
      let bytes
      if (source) {
        bytes = ArrayBuffer.isView(source)
          ? new Uint8Array(source.buffer, source.byteOffset, source.byteLength)
          : new Uint8Array(source)
      } else if (typeof this._bodyText === 'string') {
        bytes = new TextEncoder().encode(this._bodyText)
      } else {
        return undefined
      }
      return new ReadableStream({
        start(controller) {
          controller.enqueue(bytes)
          controller.close()
        },
      })
    },
  })
}

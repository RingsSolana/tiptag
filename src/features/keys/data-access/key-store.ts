import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js'
import * as SecureStore from 'expo-secure-store'

const storageKey = (wallet: string) => `rings-root.${wallet}`

export async function loadRoot(wallet: string) {
  const stored = await SecureStore.getItemAsync(storageKey(wallet))
  return stored ? hexToBytes(stored) : null
}

export async function saveRoot(wallet: string, root: Uint8Array) {
  await SecureStore.setItemAsync(storageKey(wallet), bytesToHex(root), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  })
}

export async function forgetRoot(wallet: string) {
  await SecureStore.deleteItemAsync(storageKey(wallet))
}

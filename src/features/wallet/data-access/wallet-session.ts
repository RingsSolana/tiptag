import type { WalletAssociationConfig } from '@solana-mobile/mobile-wallet-adapter-protocol'
import { transact as openWallet, type KitMobileWallet } from '@solana-mobile/mobile-wallet-adapter-protocol-kit'
import type { WalletAuthorization, WalletAuthorizationCache } from '@wallet-ui/react-native-kit'
import { createMMKV } from 'react-native-mmkv'

import { pinWalletApp } from '@/features/wallet/data-access/wallet-apps'

// Stands in for the MWA package (see metro.config.js), so every wallet-ui session goes through transact below.
// On Android that package exports nothing else.

const storage = createMMKV({ id: 'tiptag-wallet' })
const AUTHORIZATION = 'authorization'

function readAuthorization() {
  const raw = storage.getString(AUTHORIZATION)
  return raw ? (JSON.parse(raw) as WalletAuthorization) : undefined
}

// wallet-ui keeps the connection here; disconnecting clears it, and the wallet app picked with it.
export const walletCache: WalletAuthorizationCache = {
  clear: async () => {
    storage.remove(AUTHORIZATION)
    pinWalletApp(null)
  },
  get: async () => readAuthorization(),
  set: async (value) => {
    if (value) {
      storage.set(AUTHORIZATION, JSON.stringify(value))
    } else {
      storage.remove(AUTHORIZATION)
    }
  },
}

// Whichever wallet answers can swap in its own account, leaving the app holding tags and payments for another.
function onlyAccount(wallet: KitMobileWallet, connected: string | undefined): KitMobileWallet {
  return new Proxy(wallet, {
    get(target, key, receiver) {
      if (key !== 'authorize') {
        return Reflect.get(target, key, receiver)
      }
      return async (params: Parameters<KitMobileWallet['authorize']>[0]) => {
        const result = await target.authorize(params)
        if (connected && !result.accounts.some((account) => account.address === connected)) {
          throw new Error(
            "That wallet doesn't hold the connected account. Pick the wallet you connected with, or disconnect to switch.",
          )
        }
        return result
      }
    },
  })
}

export async function transact<T>(callback: (wallet: KitMobileWallet) => T, config?: WalletAssociationConfig) {
  const connected = readAuthorization()?.selectedAccount?.addressBase64
  return await openWallet((wallet) => callback(onlyAccount(wallet, connected)), config)
}

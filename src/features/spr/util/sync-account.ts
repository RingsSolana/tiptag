import {
  LocalKeys,
  Wallet,
  WalletError,
  getPrivateTokenBalances,
  getPrivateTransactions,
  initializePoseidon,
  loadPersistedWallet,
  syncPersistedWallet,
  walletSnapshotCipher,
} from '@heliuslabs/spr'
import type { SprClient } from '@heliuslabs/spr/client'
import { createMMKV } from 'react-native-mmkv'

import { networkOf, type SprNetwork } from '@/features/spr/data-access/spr-client'
import {
  accountAddress,
  forgetDerivedKeys,
  shieldedAddressOf,
  shieldedKeypair,
} from '@/features/spr/util/shielded-account'

// Synced history per account, sealed with its viewing key, so a restart only fetches what's new.
const snapshots = createMMKV({ id: 'tiptag-private' })

// Keyed by network too: devnet and mainnet share the pool's tree address.
const wallets = new Map<string, Promise<{ synced: boolean; wallet: Wallet }>>()

// Building a cipher derives the private address, so keep them.
const ciphers = new Map<string, ReturnType<typeof walletSnapshotCipher>>()

const snapshotKey = (network: SprNetwork, seed: Uint8Array) => `${network}:${accountAddress(seed)}`

async function persistence(network: SprNetwork, seed: Uint8Array) {
  // The cipher derives the private address, which needs Poseidon.
  await initializePoseidon()
  const key = snapshotKey(network, seed)
  const account = accountAddress(seed)
  let cipher = ciphers.get(account)
  if (!cipher) {
    cipher = walletSnapshotCipher(shieldedKeypair(seed))
    ciphers.set(account, cipher)
  }

  return {
    cipher,
    store: {
      load: async () => snapshots.getString(key),
      save: async (snapshot: string) => snapshots.set(key, snapshot),
    },
  }
}

async function restore(network: SprNetwork, seed: Uint8Array) {
  const wallet = await persistence(network, seed)
    .then(({ cipher, store }) => loadPersistedWallet({ cipher, store }))
    // An unreadable snapshot just means one full sync.
    .catch(() => undefined)

  return wallet
    ? { synced: true, wallet }
    : { synced: false, wallet: new Wallet({ identity: shieldedAddressOf(seed) }) }
}

function walletOf(network: SprNetwork, seed: Uint8Array) {
  const key = snapshotKey(network, seed)
  let entry = wallets.get(key)

  if (!entry) {
    entry = restore(network, seed)
    entry.catch(() => wallets.delete(key))
    wallets.set(key, entry)
  }

  return entry
}

// Balance as of the last sync on this phone, no network. Null before the first sync.
export async function savedAccount(network: SprNetwork, seed: Uint8Array) {
  const { synced, wallet } = await walletOf(network, seed)

  return synced ? { balances: getPrivateTokenBalances(wallet), transactions: getPrivateTransactions(wallet) } : null
}

export async function syncAccount(client: SprClient, seed: Uint8Array, requireSlot?: bigint) {
  const network = networkOf(client)
  const { cipher, store } = await persistence(network, seed)
  const entry = await walletOf(network, seed)
  const { wallet } = entry
  const keys = LocalKeys.fromKeypair(shieldedKeypair(seed), client.proofService)
  const config = requireSlot === undefined ? undefined : { requireSlot }

  try {
    await syncPersistedWallet({ cipher, client, config, keys, store, wallet })
  } catch (problem) {
    // The sync itself went through; the next one saves again.
    const unsaved = problem instanceof WalletError && ['WALLET_PERSIST', 'WALLET_SNAPSHOT'].includes(problem.code)
    if (!unsaved) {
      throw problem
    }
  }
  entry.synced = true

  return {
    balances: getPrivateTokenBalances(wallet),
    keys,
    transactions: getPrivateTransactions(wallet),
    wallet,
  }
}

export function forgetSavedAccounts() {
  wallets.clear()
  ciphers.clear()
  snapshots.clearAll()
  forgetDerivedKeys()
}

export type SyncedAccount = Awaited<ReturnType<typeof syncAccount>>

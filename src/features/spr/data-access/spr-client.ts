import { createSprClient, initializePoseidon } from '@heliuslabs/spr'
import { SignedTeePolicy, type SprClient } from '@heliuslabs/spr/client'
import type { SolanaClusterId } from '@wallet-ui/react-native-kit'
import { fetch } from 'expo/fetch'

import { API_URL } from '@/features/core/data-access/api-url'

export type SprNetwork = 'devnet' | 'mainnet'

const clients = new Map<SprNetwork, Promise<SprClient>>()
const networks = new WeakMap<SprClient, SprNetwork>()

export function sprNetwork(clusterId: SolanaClusterId): SprNetwork {
  return clusterId === 'solana:mainnet' ? 'mainnet' : 'devnet'
}

export function networkOf(client: SprClient) {
  const network = networks.get(client)
  if (!network) {
    throw new Error('This client did not come from getSprClient.')
  }
  return network
}

async function connect(network: SprNetwork) {
  await initializePoseidon()
  const base = `${API_URL}/spr/${network}`

  const client = await createSprClient({
    // SPR reads response bodies as streams, and on Hermes only Expo's fetch has them.
    fetch: fetch as typeof globalThis.fetch,
    indexerUrl: base,
    proofDataSource: 'prover',
    proverTee: SignedTeePolicy.forNetwork(network),
    proverUrl: base,
    solanaRpcUrl: `${API_URL}/rpc/${network}`,
  })
  networks.set(client, network)
  return client
}

export function getSprClient(network: SprNetwork) {
  let client = clients.get(network)

  if (!client) {
    client = connect(network)
    // Don't keep a failed start around for the rest of the session.
    client.catch(() => clients.delete(network))
    clients.set(network, client)
  }

  return client
}

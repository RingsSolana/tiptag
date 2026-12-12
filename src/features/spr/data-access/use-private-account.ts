import { useQuery, useQueryClient } from '@tanstack/react-query'

import { getSprClient, type SprNetwork } from '@/features/spr/data-access/spr-client'
import { accountAddress } from '@/features/spr/util/shielded-account'
import { savedAccount, syncAccount, type SyncedAccount } from '@/features/spr/util/sync-account'

type PrivateAccount = Pick<SyncedAccount, 'balances' | 'transactions'> & { feeBalance?: bigint }

export const privateAccountKey = (network: SprNetwork, account: string | null) => ['private-account', network, account]

export function usePrivateAccount(network: SprNetwork, seed: Uint8Array | null) {
  const queryClient = useQueryClient()
  const account = seed ? accountAddress(seed) : null
  const queryKey = privateAccountKey(network, account)

  return useQuery({
    enabled: !!seed,
    queryFn: async (): Promise<PrivateAccount> => {
      // Show what the last sync saw while this one catches up.
      if (!queryClient.getQueryData(queryKey)) {
        const saved = await savedAccount(network, seed!)
        if (saved) {
          queryClient.setQueryData<PrivateAccount>(queryKey, saved)
        }
      }
      const client = await getSprClient(network)
      const [synced, feeBalance] = await Promise.all([syncAccount(client, seed!), client.getBalance(account!)])
      return { balances: synced.balances, feeBalance, transactions: synced.transactions }
    },
    queryKey,
    staleTime: 15_000,
  })
}

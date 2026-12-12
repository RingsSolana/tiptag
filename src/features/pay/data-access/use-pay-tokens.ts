import type { Address } from '@solana/kit'
import { useQuery } from '@tanstack/react-query'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { getWalletHoldings } from '@/features/prices/data-access/coingecko'
import { SOL, SOL_MINT, type TokenMeta } from '@/features/prices/data-access/known-tokens'
import type { SprNetwork } from '@/features/spr/data-access/spr-client'

export interface PayToken extends TokenMeta {
  amount: bigint
}

// SOL comes from the RPC so it's fresh; on mainnet the rest of the wallet comes from CoinGecko.
export function usePayTokens(wallet: Address | undefined, network: SprNetwork) {
  const { client } = useAppCluster()

  return useQuery({
    enabled: !!wallet,
    queryFn: async (): Promise<PayToken[]> => {
      const { value: lamports } = await client.rpc.getBalance(wallet!, { commitment: 'confirmed' }).send()
      const sol: PayToken = { ...SOL, amount: lamports }
      if (network !== 'mainnet') {
        return [sol]
      }

      try {
        const holdings = await getWalletHoldings(wallet!)
        const tokens = holdings
          .filter((holding) => holding.mint !== SOL_MINT && holding.priceUsd && (holding.valueUsd ?? 0) >= 0.01)
          .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))
        return [sol, ...tokens]
      } catch {
        return [sol]
      }
    },
    queryKey: ['pay-tokens', network, wallet],
    staleTime: 30_000,
  })
}

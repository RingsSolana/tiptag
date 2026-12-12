import { useQueries } from '@tanstack/react-query'

import type { PayToken } from '@/features/pay/data-access/use-pay-tokens'
import { tokenMetaQuery } from '@/features/prices/data-access/use-prices'
import type { SprNetwork } from '@/features/spr/data-access/spr-client'
import { usePrivateAccount } from '@/features/spr/data-access/use-private-account'

// The private balance as tokens to pay with, minus any CoinGecko can't price.
export function usePrivateTokens(network: SprNetwork, seed: Uint8Array | null) {
  const account = usePrivateAccount(network, seed)
  const balances = account.data?.balances.filter((balance) => balance.amount > 0n) ?? []
  const metas = useQueries({ queries: balances.map((balance) => tokenMetaQuery(balance.mint)) })

  const tokens: PayToken[] = []
  balances.forEach((balance, index) => {
    const meta = metas[index]?.data
    if (meta) {
      tokens.push({ ...meta, amount: balance.amount, mint: balance.mint })
    }
  })

  return { account, tokens }
}

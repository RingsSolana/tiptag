import { queryOptions, useQuery } from '@tanstack/react-query'

import { getFiatPerUsd, getTokenMeta, getUsdPrices } from '@/features/prices/data-access/coingecko'
import { isSol, SOL, SOL_MINT } from '@/features/prices/data-access/known-tokens'

export function useFiatPerUsd(currency: string) {
  return useQuery({
    queryFn: () => getFiatPerUsd(currency),
    queryKey: ['fiat-per-usd', currency],
    refetchInterval: 60_000,
    staleTime: 30_000,
  })
}

export function useUsdPrices(mints: string[]) {
  const key = [...new Set(mints)].sort().join(',')

  return useQuery({
    enabled: key.length > 0,
    queryFn: () => getUsdPrices(key.split(',')),
    queryKey: ['usd-prices', key],
    refetchInterval: 30_000,
    staleTime: 15_000,
  })
}

export function useTokenMeta(mint: string) {
  return useQuery(tokenMetaQuery(mint))
}

export function tokenMetaQuery(mint: string) {
  return queryOptions({
    queryFn: async () => {
      if (!isSol(mint)) {
        return await getTokenMeta(mint)
      }
      // Only the picture comes from CoinGecko; its name for wrapped SOL isn't what people expect to read.
      const image = await getTokenMeta(SOL_MINT).then(
        (meta) => meta.image,
        () => undefined,
      )
      return { ...SOL, image, priceUsd: null }
    },
    queryKey: ['token-meta', isSol(mint) ? SOL_MINT : mint],
    retry: 1,
    staleTime: 60 * 60 * 1000,
  })
}

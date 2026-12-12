import { useFiatPerUsd, useUsdPrices } from '@/features/prices/data-access/use-prices'
import { toUnits } from '@/features/prices/util/format'

// How much of each token a fiat amount comes to, at CoinGecko's prices.
export function useFiatQuote(mints: string[], currency: string, fiat: number) {
  const prices = useUsdPrices(mints)
  const fiatPerUsd = useFiatPerUsd(currency)

  return {
    error: prices.error ?? fiatPerUsd.error,
    quote: (token: { decimals: number; mint: string }) => {
      const usd = prices.data?.[token.mint]
      if (!usd || !fiatPerUsd.data || !(fiat > 0)) {
        return null
      }
      return toUnits(fiat / (usd * fiatPerUsd.data), token.decimals)
    },
  }
}

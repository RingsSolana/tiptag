import { useFiatPerUsd, useTokenMeta, useUsdPrices } from '@/features/prices/data-access/use-prices'
import { formatFiat, formatUnits } from '@/features/prices/util/format'
import { ellipsify } from '@/features/wallet/util/ellipsify'

// "0.026 SOL" and what it's worth, once the token and its price are known.
export function useTokenAmount(mint: string, amount: bigint, currency: string) {
  const meta = useTokenMeta(mint)
  const prices = useUsdPrices([mint])
  const fiatPerUsd = useFiatPerUsd(currency)
  const decimals = meta.data?.decimals
  const price = prices.data?.[mint]
  const value =
    decimals !== undefined && price && fiatPerUsd.data
      ? (Number(amount) / 10 ** decimals) * price * fiatPerUsd.data
      : null

  return {
    fiat: value === null ? null : formatFiat(value, currency),
    text: meta.data
      ? `${formatUnits(amount, meta.data.decimals, 4)} ${meta.data.symbol}`
      : `${amount} of ${ellipsify(mint, 4)}`,
  }
}

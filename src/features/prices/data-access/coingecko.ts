import { fetchJson } from '@/features/core/data-access/fetch-json'
import { NATIVE_SOL, SOL_MINT, type TokenMeta } from '@/features/prices/data-access/known-tokens'

// Every call goes through the Tip Tag server, which adds the CoinGecko key and caches for a bit.

interface TokenPricesResponse {
  data: { attributes: { token_prices: Record<string, string | null> } }
}

interface ExchangeRatesResponse {
  rates: Record<string, { name: string; type: string; unit: string; value: number }>
}

interface WalletBalancesResponse {
  data: {
    attributes: {
      balances: {
        address: string
        balance_raw: string
        decimals: number
        name: string
        network: string
        price_usd: string | null
        symbol: string
        token_type: string
        value_usd: string | null
      }[]
    }
  }
}

interface TokenResponse {
  data: {
    attributes: { decimals: number; image_url: string | null; name: string; price_usd: string | null; symbol: string }
  }
}

export interface Holding extends TokenMeta {
  amount: bigint
  priceUsd: number | null
  valueUsd: number | null
}

const toNumber = (value: string | null | undefined) => (value ? Number(value) : null)

export async function getUsdPrices(mints: string[]) {
  const unique = [...new Set(mints.map((mint) => (mint === NATIVE_SOL ? SOL_MINT : mint)))].sort()
  if (!unique.length) {
    return {}
  }
  const { data } = await fetchJson<TokenPricesResponse>(
    `/cg/onchain/simple/networks/solana/token_price/${unique.join(',')}`,
  )
  const prices: Record<string, number> = {}
  for (const [mint, price] of Object.entries(data.attributes.token_prices)) {
    if (price) {
      prices[mint] = Number(price)
    }
  }
  // CoinGecko prices SOL as wrapped SOL; the pool's balances call it by its native address.
  if (prices[SOL_MINT]) {
    prices[NATIVE_SOL] = prices[SOL_MINT]
  }
  return prices
}

// CoinGecko's rates are all quoted against BTC, so a fiat-per-USD rate is a ratio of two of them.
export async function getFiatPerUsd(currency: string) {
  const { rates } = await fetchJson<ExchangeRatesResponse>('/cg/exchange_rates')
  const fiat = rates[currency.toLowerCase()]
  if (!fiat || !rates.usd) {
    throw new Error(`CoinGecko has no exchange rate for ${currency.toUpperCase()}.`)
  }
  return fiat.value / rates.usd.value
}

export async function getWalletHoldings(wallet: string): Promise<Holding[]> {
  const { data } = await fetchJson<WalletBalancesResponse>(`/cg/onchain/wallets/${wallet}/balances?networks=solana`)

  return data.attributes.balances
    .filter((balance) => balance.network === 'solana')
    .map((balance) => ({
      amount: BigInt(balance.balance_raw),
      decimals: balance.decimals,
      mint: balance.address === NATIVE_SOL ? SOL_MINT : balance.address,
      name: balance.name,
      priceUsd: toNumber(balance.price_usd),
      symbol: balance.symbol,
      valueUsd: toNumber(balance.value_usd),
    }))
}

export async function getTokenMeta(mint: string): Promise<TokenMeta & { priceUsd: number | null }> {
  const { data } = await fetchJson<TokenResponse>(`/cg/onchain/networks/solana/tokens/${mint}`)
  const token = data.attributes

  return {
    decimals: token.decimals,
    image: token.image_url ?? undefined,
    mint,
    name: token.name,
    priceUsd: toNumber(token.price_usd),
    symbol: token.symbol,
  }
}

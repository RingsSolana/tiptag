// A short list keeps the picker usable; CoinGecko's exchange_rates covers all of them.
export const CURRENCIES = ['usd', 'eur', 'gbp', 'chf', 'jpy', 'inr', 'brl', 'ngn'] as const

// Top-up suggestions, scaled for the currencies where 5 of something buys next to nothing.
const TOP_UP_AMOUNTS: Record<string, number[]> = {
  brl: [25, 50, 100],
  inr: [500, 1000, 2000],
  jpy: [1000, 2000, 5000],
  ngn: [5000, 10000, 20000],
}

export function topUpAmounts(currency: string) {
  return TOP_UP_AMOUNTS[currency] ?? [5, 10, 20]
}

export function parseAmounts(text: string) {
  return text
    .split(/[\s,;]+/)
    .map((part) => Number(part))
    .filter((amount) => Number.isFinite(amount) && amount > 0)
    .slice(0, 3)
}

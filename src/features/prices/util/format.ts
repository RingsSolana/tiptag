export function formatUnits(amount: bigint, decimals: number, maxFraction = 6) {
  const base = 10n ** BigInt(decimals)
  const whole = amount / base
  const fraction = (amount % base).toString().padStart(decimals, '0').slice(0, maxFraction).replace(/0+$/, '')

  return fraction ? `${whole.toLocaleString()}.${fraction}` : whole.toLocaleString()
}

export function toUnits(value: number, decimals: number) {
  return BigInt(Math.round(value * 10 ** decimals))
}

export function formatFiat(value: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      currency: currency.toUpperCase(),
      maximumFractionDigits: value > 0 && value < 0.01 ? 4 : 2,
      style: 'currency',
    }).format(value)
  } catch {
    return `${value.toFixed(2)} ${currency.toUpperCase()}`
  }
}

// For suggested amounts: €2 rather than €2.00.
export function formatFiatShort(value: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      currency: currency.toUpperCase(),
      maximumFractionDigits: 2,
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      style: 'currency',
    }).format(value)
  } catch {
    return `${value} ${currency.toUpperCase()}`
  }
}

export function currencySymbol(currency: string) {
  try {
    const parts = new Intl.NumberFormat(undefined, {
      currency: currency.toUpperCase(),
      currencyDisplay: 'narrowSymbol',
      style: 'currency',
    }).formatToParts(0)
    return parts.find((part) => part.type === 'currency')?.value ?? currency.toUpperCase()
  } catch {
    return currency.toUpperCase()
  }
}

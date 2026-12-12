import { API_URL } from '@/features/core/data-access/api-url'
import type { SprNetwork } from '@/features/spr/data-access/spr-client'

// Links point at the server's /pay page, which hands off to the app. A local dev server can't, so dev keeps the scheme.
const LINK_BASE = API_URL.startsWith('https://') ? `${API_URL}/pay` : 'tiptag://pay'

// Everything a payer needs is in the link, so a printed QR code works without any server lookup.
export interface TagLink {
  amounts: number[]
  currency: string
  name: string
  network: SprNetwork
  to: string
}

export type TagLinkParams = Partial<Record<'amt' | 'cur' | 'name' | 'net' | 'to', string | string[]>>

export function createTagLink(tag: TagLink) {
  const params: Record<string, string> = {
    to: tag.to,
    name: tag.name,
    cur: tag.currency,
    amt: tag.amounts.join(','),
    net: tag.network,
  }
  const query = Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&')

  return `${LINK_BASE}?${query}`
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

export function tagFromParams(params: TagLinkParams): TagLink | null {
  const to = first(params.to)
  if (!to || !/^[1-9A-HJ-NP-Za-km-z]{100,160}$/.test(to)) {
    return null
  }

  const amounts = (first(params.amt) ?? '')
    .split(',')
    .map(Number)
    .filter((amount) => Number.isFinite(amount) && amount > 0)
    .slice(0, 4)

  return {
    amounts: amounts.length ? amounts : [2, 5, 10],
    currency: (first(params.cur) ?? 'usd').toLowerCase().slice(0, 3),
    name: (first(params.name) ?? 'Tip jar').slice(0, 40),
    network: first(params.net) === 'mainnet' ? 'mainnet' : 'devnet',
    to,
  }
}

// Takes both the https form and the older tiptag:// one that early QR codes carry.
export function parseTagLink(link: string) {
  const match = /^(?:tiptag:\/\/|https?:\/\/[^\s?#]+\/)pay\/?\?(.*)$/.exec(link.trim())
  if (!match) {
    return null
  }

  const params: TagLinkParams = {}
  for (const pair of match[1].split('&')) {
    const [key, value = ''] = pair.split('=')
    if (key === 'amt' || key === 'cur' || key === 'name' || key === 'net' || key === 'to') {
      try {
        params[key] = decodeURIComponent(value.replace(/\+/g, ' '))
      } catch {
        return null
      }
    }
  }

  return tagFromParams(params)
}

// Route params for /pay use the link's own names.
export function tagLinkParams(tag: TagLink) {
  return {
    amt: tag.amounts.join(','),
    cur: tag.currency,
    name: tag.name,
    net: tag.network,
    to: tag.to,
  }
}

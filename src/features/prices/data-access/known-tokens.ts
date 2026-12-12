import { address } from '@solana/kit'

// Wrapped SOL's mint stands for SOL in the private pool and in CoinGecko's on-chain prices.
export const SOL_MINT = address('So11111111111111111111111111111111111111112')

// Native SOL goes by the system program's address, both in CoinGecko's wallet balances and in the private pool.
export const NATIVE_SOL = address('11111111111111111111111111111111')

export const isSol = (mint: string) => mint === SOL_MINT || mint === NATIVE_SOL

export interface TokenMeta {
  decimals: number
  image?: string
  mint: string
  name: string
  symbol: string
}

export const SOL: TokenMeta = { decimals: 9, mint: SOL_MINT, name: 'Solana', symbol: 'SOL' }

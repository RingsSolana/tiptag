import { address } from '@solana/kit'
import { useQuery } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { usePayTokens } from '@/features/pay/data-access/use-pay-tokens'
import { getFloatNeeded, splitDeposit, type DepositPlan } from '@/features/pay/util/build-deposit'
import { SOL, SOL_MINT } from '@/features/prices/data-access/known-tokens'
import { useFiatQuote } from '@/features/prices/data-access/use-fiat-quote'
import { useTokenMeta } from '@/features/prices/data-access/use-prices'
import { getSprClient, type SprNetwork } from '@/features/spr/data-access/spr-client'
import { parsePrivateAddress } from '@/features/spr/util/shielded-account'
import { formatError } from '@/features/wallet/util/format-error'

// Room for the network fee when the deposit itself is paid in SOL.
const SOL_FEE_BUFFER = 20_000n
// Solana won't leave a wallet holding less than this (rent for an empty account).
const WALLET_MINIMUM = 890_880n

// What paying a fiat amount into a private address takes from the connected wallet, in the token picked.
export function useDepositPlan({
  currency,
  enabled = true,
  fiat,
  mint,
  network,
  to,
}: {
  currency: string
  enabled?: boolean
  fiat: number
  mint: string
  network: SprNetwork
  to: string
}) {
  const { account } = useMobileWallet()
  const tokens = usePayTokens(account?.address, network)
  const solImage = useTokenMeta(SOL_MINT).data?.image
  const list = (tokens.data ?? [{ ...SOL, amount: 0n }]).map((token) =>
    token.mint === SOL_MINT && !token.image ? { ...token, image: solImage } : token,
  )
  const { error: priceError, quote } = useFiatQuote(
    list.map((token) => token.mint),
    currency,
    fiat,
  )
  const float = useQuery({
    enabled,
    queryFn: async () => getFloatNeeded(await getSprClient(network), parsePrivateAddress(to)),
    queryKey: ['fee-float', network, to],
  })

  const token = list.find((item) => item.mint === mint) ?? list[0]
  const needed = quote(token)

  let plan: DepositPlan | null = null
  let planError: string | null = null
  if (needed !== null && float.data !== undefined) {
    try {
      plan = splitDeposit(needed, address(token.mint), float.data)
    } catch (error) {
      planError = formatError(error)
    }
  }

  const sol = list.find((item) => item.mint === SOL_MINT)?.amount ?? 0n
  const isShort =
    !!account &&
    !!tokens.data &&
    needed !== null &&
    (token.mint === SOL_MINT
      ? needed + SOL_FEE_BUFFER + WALLET_MINIMUM > sol
      : needed > token.amount || (plan?.float ?? 0n) + SOL_FEE_BUFFER + WALLET_MINIMUM > sol)

  return { isShort, list, plan, planError, priceError, quote, token }
}

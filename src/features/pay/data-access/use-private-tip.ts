import type { Address } from '@solana/kit'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { getSprClient, type SprNetwork } from '@/features/spr/data-access/spr-client'
import { payPrivately } from '@/features/spr/util/private-transfer'
import { parsePrivateAddress } from '@/features/spr/util/shielded-account'

// The private balance's own key signs, so there's nothing to approve in the wallet.
export function usePrivateTip() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      amount,
      asset,
      network,
      seed,
      to,
    }: {
      amount: bigint
      asset: Address
      network: SprNetwork
      seed: Uint8Array
      to: string
    }) => {
      const client = await getSprClient(network)
      const { signature } = await payPrivately(client, { amount, asset, seed, to: parsePrivateAddress(to) })
      return signature
    },
    onSettled: (_signature, _error, { network }) => {
      void queryClient.invalidateQueries({ queryKey: ['private-account', network] })
    },
  })
}

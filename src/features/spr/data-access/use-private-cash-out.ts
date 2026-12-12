import type { Address } from '@solana/kit'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { getSprClient, type SprNetwork } from '@/features/spr/data-access/spr-client'
import { sendEverything } from '@/features/spr/util/private-transfer'

export function usePrivateCashOut({
  network,
  seed,
  wallet,
}: {
  network: SprNetwork
  seed: Uint8Array
  wallet: Address
}) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const client = await getSprClient(network)
      const signatures = await sendEverything(client, { seed, to: wallet })
      if (!signatures.length) {
        throw new Error('Nothing to cash out yet.')
      }
      return signatures
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['private-account', network] })
      void queryClient.invalidateQueries({ queryKey: ['get-balance'] })
      void queryClient.invalidateQueries({ queryKey: ['pay-tokens'] })
    },
  })
}

import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Address } from '@solana/kit'

import { NATIVE_SOL } from '@/features/prices/data-access/known-tokens'
import { getSprClient, type SprNetwork } from '@/features/spr/data-access/spr-client'
import { sendAll, sendEverything, type SendStep } from '@/features/spr/util/private-transfer'
import { shieldedAddressOf } from '@/features/spr/util/shielded-account'

export type MoveStep = SendStep | 'sync'

export function useMoveTips({
  network,
  onStep,
  ringsSeed,
  tagSeed,
}: {
  network: SprNetwork
  onStep?: (step: MoveStep) => void
  ringsSeed: Uint8Array
  tagSeed: Uint8Array
}) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      onStep?.('prove')
      const client = await getSprClient(network)
      const signatures = await sendEverything(client, {
        backup: ringsSeed,
        onStep,
        seed: tagSeed,
        to: shieldedAddressOf(ringsSeed),
      })
      if (!signatures.length) {
        throw new Error('Nothing to move yet.')
      }

      onStep?.('sync')
      await queryClient.invalidateQueries({ queryKey: ['private-account', network] })
      return signatures
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ['private-account', network] }),
  })
}

export function useCashOut({
  network,
  ringsSeed,
  tagSeed,
  wallet,
}: {
  network: SprNetwork
  ringsSeed: Uint8Array
  tagSeed: Uint8Array
  wallet: Address
}) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const client = await getSprClient(network)
      const signatures = await sendAll(client, { asset: NATIVE_SOL, backup: ringsSeed, seed: tagSeed, to: wallet })
      if (!signatures.length) {
        throw new Error('No SOL tips on this tag yet.')
      }
      return signatures
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['private-account', network] })
      void queryClient.invalidateQueries({ queryKey: ['get-balance'] })
    },
  })
}

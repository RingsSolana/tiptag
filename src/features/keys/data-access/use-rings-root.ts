import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { forgetRoot, loadRoot, saveRoot } from '@/features/keys/data-access/key-store'
import { deriveRoot } from '@/features/keys/util/derive-keys'
import { ringsKeyMessage } from '@/features/keys/util/rings-key-message'
import { signatureFromWallet } from '@/features/keys/util/signature-from-wallet'
import { forgetSavedAccounts } from '@/features/spr/util/sync-account'

export function useRingsRoot() {
  const { account, signMessages } = useMobileWallet()
  const queryClient = useQueryClient()
  const wallet = account?.address
  const queryKey = ['rings-root', wallet]

  const stored = useQuery({
    enabled: !!wallet,
    queryFn: () => loadRoot(wallet!),
    queryKey,
    staleTime: Infinity,
  })

  const unlock = useMutation({
    mutationFn: async () => {
      if (!wallet) {
        throw new Error('Connect a wallet first.')
      }
      const message = new TextEncoder().encode(ringsKeyMessage(wallet))
      const signed = await signMessages(message)
      const root = deriveRoot(wallet, signatureFromWallet(signed, message, wallet))
      await saveRoot(wallet, root)
      return root
    },
    onSuccess: (root) => queryClient.setQueryData(queryKey, root),
  })

  const lock = useMutation({
    mutationFn: async () => {
      if (wallet) {
        await forgetRoot(wallet)
      }
      forgetSavedAccounts()
    },
    onSuccess: () => queryClient.setQueryData(queryKey, null),
  })

  return {
    isLoading: stored.isLoading,
    lock,
    root: stored.data ?? null,
    unlock,
    wallet,
  }
}

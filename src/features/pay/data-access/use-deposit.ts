import {
  appendTransactionMessageInstructions,
  assertIsTransactionMessageWithSingleSendingSigner,
  createTransactionMessage,
  getBase58Decoder,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signAndSendTransactionMessageWithSigners,
  signature,
  type Address,
  type Blockhash,
} from '@solana/kit'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import type { SolanaClient } from '@/features/cluster/data-access/create-solana-client'
import { waitForSignature } from '@/features/cluster/data-access/wait-for-signature'
import { buildDepositInstructions, type DepositPlan } from '@/features/pay/util/build-deposit'
import { getSprClient, type SprNetwork } from '@/features/spr/data-access/spr-client'
import { parsePrivateAddress } from '@/features/spr/util/shielded-account'
import { isWalletDeclined } from '@/features/wallet/util/is-wallet-declined'

// Asks a few times: when the wallet hands back, the app can still be in the background with no network.
async function hasExpired(client: SolanaClient, blockhash: Blockhash) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const valid = await client.rpc
      .isBlockhashValid(blockhash, { commitment: 'confirmed' })
      .send()
      .then(
        ({ value }) => value,
        () => null,
      )
    if (valid !== null) {
      return !valid
    }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  return false
}

// Pays from the connected wallet into a private address: a tip into a tag, or a top-up of your own balance.
export function useDeposit() {
  const { account, getTransactionSigner } = useMobileWallet()
  const { client: rpcClient } = useAppCluster()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      mint,
      network,
      plan,
      to,
    }: {
      mint: Address
      network: SprNetwork
      plan: DepositPlan
      to: string
    }) => {
      if (!account) {
        throw new Error('Connect a wallet first.')
      }
      const client = await getSprClient(network)
      const {
        context: { slot: minContextSlot },
        value: latestBlockhash,
      } = await rpcClient.rpc.getLatestBlockhash({ commitment: 'confirmed' }).send()
      const payer = getTransactionSigner(account.address, minContextSlot)
      const instructions = await buildDepositInstructions({ client, mint, payer, plan, to: parsePrivateAddress(to) })

      const message = pipe(
        createTransactionMessage({ version: 0 }),
        (tx) => setTransactionMessageFeePayerSigner(payer, tx),
        (tx) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, tx),
        (tx) => appendTransactionMessageInstructions(instructions, tx),
      )
      assertIsTransactionMessageWithSingleSendingSigner(message)

      let sent
      try {
        sent = signature(getBase58Decoder().decode(await signAndSendTransactionMessageWithSigners(message)))
      } catch (error) {
        // A blockhash lives for 150 blocks, well under a minute on devnet, so a slow approval can outlast it.
        if (!isWalletDeclined(error) && (await hasExpired(rpcClient, latestBlockhash.blockhash))) {
          throw new Error('The approval took too long, so the network let it expire. Try again.')
        }
        throw error
      }
      await waitForSignature(rpcClient, sent)
      return sent
    },
    onSuccess: (_sent, { network }) => {
      void queryClient.invalidateQueries({ queryKey: ['pay-tokens'] })
      void queryClient.invalidateQueries({ queryKey: ['fee-float'] })
      void queryClient.invalidateQueries({ queryKey: ['get-balance'] })
      void queryClient.invalidateQueries({ queryKey: ['private-account', network] })
    },
  })
}

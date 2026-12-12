import type { Signature } from '@solana/kit'

import type { SolanaClient } from '@/features/cluster/data-access/create-solana-client'

export async function waitForSignature(client: SolanaClient, signature: Signature, timeoutMs = 45_000) {
  const until = Date.now() + timeoutMs

  while (Date.now() < until) {
    // Right after a wallet hands control back the app can still be in the background, and its first requests fail.
    const status = await client.rpc
      .getSignatureStatuses([signature])
      .send()
      .then(
        ({ value }) => value[0],
        () => null,
      )
    if (status?.err) {
      throw new Error('The transaction failed on chain.')
    }
    if (status?.confirmationStatus === 'confirmed' || status?.confirmationStatus === 'finalized') {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }

  throw new Error('Still waiting for the network. Check again in a minute.')
}

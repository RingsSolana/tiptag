import { buildTransferTransaction, buildWithdrawalTransaction, type ShieldedAddress } from '@heliuslabs/spr'
import type { SprClient } from '@heliuslabs/spr/client'
import { ed25519 } from '@noble/curves/ed25519.js'
import { getBase64EncodedWireTransaction, type Address, type Transaction } from '@solana/kit'

import { NATIVE_SOL } from '@/features/prices/data-access/known-tokens'
import { accountAddress } from '@/features/spr/util/shielded-account'
import { syncAccount } from '@/features/spr/util/sync-account'

// What the account must keep in public SOL: rent for an empty account plus one fee.
export const MIN_FEE_BALANCE = 890_880n + 20_000n

// A proof takes a limited number of notes, so big piles go out in a few rounds.
const NOTES_PER_ROUND = 16

const poll = { poll: { delayMs: 500n, maxDelayMs: 500n, numRetries: 120 } }

export type SendStep = 'prove' | 'send'

// A private address gets a private transfer; a plain wallet address gets a withdrawal.
export type Destination = Address | ShieldedAddress

async function signAndSend(client: SprClient, transaction: Transaction, seeds: Uint8Array[]) {
  const signatures: Record<string, Uint8Array | null> = { ...transaction.signatures }
  for (const seed of seeds) {
    signatures[accountAddress(seed)] = ed25519.sign(new Uint8Array(transaction.messageBytes), seed)
  }
  const signed = { ...transaction, signatures } as Transaction
  const signature = await client.solanaRpc
    .sendTransaction(getBase64EncodedWireTransaction(signed), { encoding: 'base64', preflightCommitment: 'confirmed' })
    .send()
  const slot = await client.confirmTransaction(signature, poll)

  return { signature, slot }
}

// An account pays its own fees; a tag that has run dry can lean on the private balance behind it.
async function feePayer(client: SprClient, seed: Uint8Array, backup?: Uint8Array) {
  for (const candidate of backup ? [seed, backup] : [seed]) {
    if ((await client.getBalance(accountAddress(candidate))) >= MIN_FEE_BALANCE) {
      return candidate
    }
  }
  throw new Error('Not enough SOL for network fees. A top-up of your private balance covers them.')
}

async function tokenProgramOf(client: SprClient, asset: Address) {
  return asset === NATIVE_SOL ? undefined : (await client.getAccount(asset))?.owner
}

function nextBatch(notes: readonly { amount: bigint }[]) {
  return [...notes]
    .sort((a, b) => (a.amount > b.amount ? -1 : a.amount < b.amount ? 1 : 0))
    .slice(0, NOTES_PER_ROUND)
    .reduce((sum, note) => sum + note.amount, 0n)
}

// Sends everything of one asset in as many rounds as it takes.
export async function sendAll(
  client: SprClient,
  {
    asset,
    backup,
    onStep,
    seed,
    to,
  }: { asset: Address; backup?: Uint8Array; onStep?: (step: SendStep) => void; seed: Uint8Array; to: Destination },
) {
  const signatures: string[] = []
  let slot: bigint | undefined

  for (;;) {
    const { keys, wallet } = await syncAccount(client, seed, slot)
    // The balance list leaves the notes out; asking for one mint brings them along.
    const amount = nextBatch(wallet.balance(asset).utxos)
    if (amount === 0n) {
      return signatures
    }

    const payer = await feePayer(client, seed, backup)
    const common = { amount, asset, client, feePayer: accountAddress(payer), keys, wallet }
    onStep?.('prove')
    const transaction =
      typeof to === 'string'
        ? await buildWithdrawalTransaction({
            ...common,
            recipient: to,
            splTokenProgram: await tokenProgramOf(client, asset),
          })
        : await buildTransferTransaction({ ...common, recipient: to })
    onStep?.('send')
    const sent = await signAndSend(client, transaction, [seed, payer])
    signatures.push(sent.signature)
    slot = sent.slot
  }
}

// Every asset the account holds, one after another.
export async function sendEverything(
  client: SprClient,
  options: { backup?: Uint8Array; onStep?: (step: SendStep) => void; seed: Uint8Array; to: Destination },
) {
  const { balances } = await syncAccount(client, options.seed)
  const signatures: string[] = []

  for (const balance of balances) {
    if (balance.amount > 0n) {
      signatures.push(...(await sendAll(client, { ...options, asset: balance.mint })))
    }
  }
  return signatures
}

export async function payPrivately(
  client: SprClient,
  { amount, asset, seed, to }: { amount: bigint; asset: Address; seed: Uint8Array; to: ShieldedAddress },
) {
  const payer = await feePayer(client, seed)
  const { keys, wallet } = await syncAccount(client, seed)
  const transaction = await buildTransferTransaction({
    amount,
    asset,
    client,
    feePayer: accountAddress(payer),
    keys,
    recipient: to,
    wallet,
  })

  return signAndSend(client, transaction, [seed, payer])
}

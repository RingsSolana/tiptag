import type { Bytes32, ShieldedAddress } from '@heliuslabs/spr'
import { getAssociatedTokenAddress, getSplAssetVaultAddress } from '@heliuslabs/spr/addresses'
import type { SprClient } from '@heliuslabs/spr/client'
import {
  DepositAsset,
  getCreateSplInterfaceInstructionAsync,
  getDepositInstructionAsync,
} from '@heliuslabs/spr/instructions'
import { getTransferSolInstruction } from '@solana-program/system'
import type { Address, Instruction, TransactionSigner } from '@solana/kit'

import { SOL_MINT } from '@/features/prices/data-access/known-tokens'
import { feeAccountOf } from '@/features/spr/util/shielded-account'

// Spending from a private address costs its account a small fee each time; deposits keep this much public SOL there.
const FEE_FLOAT = 4_000_000n
const FEE_FLOAT_LOW = 1_500_000n

export interface DepositPlan {
  // What lands in the private balance.
  amount: bigint
  // Public SOL sent to the account's fee balance next to it, zero when it has enough.
  float: bigint
}

export async function getFloatNeeded(client: SprClient, to: ShieldedAddress) {
  const balance = await client.getBalance(feeAccountOf(to))
  return balance < FEE_FLOAT_LOW ? FEE_FLOAT - balance : 0n
}

// A SOL deposit pays the float out of itself; a token deposit adds it in SOL on top.
export function splitDeposit(total: bigint, mint: Address, float: bigint): DepositPlan {
  const amount = mint === SOL_MINT ? total - float : total
  if (amount <= 0n) {
    throw new Error('Too small to also cover the fee balance this first time. Pick a bigger amount.')
  }
  return { amount, float }
}

export async function buildDepositInstructions({
  client,
  mint,
  payer,
  plan,
  to,
}: {
  client: SprClient
  mint: Address
  payer: TransactionSigner
  plan: DepositPlan
  to: ShieldedAddress
}) {
  const instructions: Instruction[] = []

  if (plan.float > 0n) {
    instructions.push(getTransferSolInstruction({ amount: plan.float, destination: feeAccountOf(to), source: payer }))
  }

  let asset: DepositAsset = DepositAsset.sol()
  if (mint !== SOL_MINT) {
    const tokenProgram = (await client.getAccount(mint))?.owner
    if (!tokenProgram) {
      throw new Error(`Token ${mint} was not found on this network.`)
    }
    // The first private deposit of a token opens its vault; the depositor pays the rent.
    if (!(await client.getAccount(await getSplAssetVaultAddress(mint)))) {
      instructions.push(await getCreateSplInterfaceInstructionAsync({ authority: payer, mint, tokenProgram }))
    }
    asset = DepositAsset.spl({
      mint,
      sourceTokenAccount: await getAssociatedTokenAddress(payer.address, mint, tokenProgram),
      tokenProgram,
    })
  }

  instructions.push(
    await getDepositInstructionAsync({
      deposits: [
        {
          amount: plan.amount,
          asset,
          recipientOwnerHash: to.ownerHash() as Bytes32,
          viewTag: to.confidentialViewTag() as Bytes32,
        },
      ],
      depositor: payer,
      tree: client.tree,
    }),
  )

  return instructions
}

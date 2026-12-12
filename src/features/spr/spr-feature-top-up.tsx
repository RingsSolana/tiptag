import { address } from '@solana/kit'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { CenterBlock } from '@/components/center-block'
import { Footnote } from '@/components/footnote'
import { Notice } from '@/components/notice'
import { Screen } from '@/components/screen'
import { Label } from '@/components/text'
import { colors } from '@/components/theme'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useRingsRoot } from '@/features/keys/data-access/use-rings-root'
import { KeysFeatureUnlock } from '@/features/keys/keys-feature-unlock'
import { ringsAccountSeed } from '@/features/keys/util/derive-keys'
import { useDeposit } from '@/features/pay/data-access/use-deposit'
import { useDepositPlan } from '@/features/pay/data-access/use-deposit-plan'
import { PayUiAmounts } from '@/features/pay/ui/pay-ui-amounts'
import { PayUiTokenList } from '@/features/pay/ui/pay-ui-token-list'
import { SOL_MINT } from '@/features/prices/data-access/known-tokens'
import { PricesUiAttribution } from '@/features/prices/ui/prices-ui-attribution'
import { formatFiat, formatUnits } from '@/features/prices/util/format'
import { sprNetwork, type SprNetwork } from '@/features/spr/data-access/spr-client'
import { privateAddressOf } from '@/features/spr/util/shielded-account'
import { useTags } from '@/features/tag/data-access/tag-store'
import { topUpAmounts } from '@/features/tag/util/currencies'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { formatError } from '@/features/wallet/util/format-error'
import { isWalletDeclined } from '@/features/wallet/util/is-wallet-declined'

export function SprFeatureTopUp() {
  const { account } = useMobileWallet()
  const { cluster } = useAppCluster()
  const network = sprNetwork(cluster.id)
  const { isLoading, root } = useRingsRoot()
  // No currency setting, so go with the first tag's.
  const currency = useTags(account?.address, network)[0]?.currency ?? 'usd'

  if (!account) {
    return (
      <Screen fill>
        <CenterBlock icon="wallet-outline" title="Top up">
          Connect the wallet you want to pay from.
        </CenterBlock>
        <WalletUiConnectButton />
      </Screen>
    )
  }

  if (isLoading) {
    return (
      <Screen fill style={styles.loading}>
        <ActivityIndicator color={colors.text2} />
      </Screen>
    )
  }

  if (!root) {
    return <KeysFeatureUnlock />
  }

  return <TopUpForm currency={currency} network={network} to={privateAddressOf(ringsAccountSeed(root))} />
}

function TopUpForm({ currency, network, to }: { currency: string; network: SprNetwork; to: string }) {
  const router = useRouter()
  const amounts = topUpAmounts(currency)
  const [selected, setSelected] = useState(amounts[0])
  const [custom, setCustom] = useState('')
  const [mint, setMint] = useState<string>(SOL_MINT)
  const fiat = custom ? Number(custom.replace(',', '.')) : selected
  const { isShort, list, plan, planError, priceError, quote, token } = useDepositPlan({
    currency,
    fiat,
    mint,
    network,
    to,
  })
  const deposit = useDeposit()

  if (deposit.data) {
    return (
      <Screen fill>
        <CenterBlock icon="checkmark" title="Topped up" tone="success">
          {`${formatFiat(fiat, currency)} went into your private balance.`}
        </CenterBlock>
        <Button onPress={() => router.back()}>Done</Button>
      </Screen>
    )
  }

  const label = deposit.isPending
    ? 'Confirm in your wallet...'
    : isShort
      ? `Not enough ${token.symbol}`
      : fiat > 0
        ? `Top up ${formatFiat(fiat, currency)}`
        : 'Top up'

  return (
    <Screen>
      {priceError ? (
        <Notice detail={formatError(priceError)} kind="error" title="No price right now">
          CoinGecko didn&apos;t answer, so the top-up can&apos;t be priced. Try again in a moment.
        </Notice>
      ) : null}

      <PayUiAmounts
        amounts={amounts}
        currency={currency}
        custom={custom}
        onCustomChange={(value) => {
          setCustom(value)
          deposit.reset()
        }}
        onSelect={(value) => {
          setSelected(value)
          deposit.reset()
        }}
        selected={selected}
      />

      <View style={styles.section}>
        <Label>Pay with</Label>
        <PayUiTokenList
          onSelect={(value) => {
            setMint(value)
            deposit.reset()
          }}
          quote={quote}
          selected={token.mint}
          tokens={list}
        />
        {network === 'devnet' ? (
          <Footnote>Devnet SOL is priced like real SOL so the numbers look right.</Footnote>
        ) : null}
      </View>

      {plan && plan.float > 0n ? (
        <Notice>
          {`${formatUnits(plan.float, 9, 4)} SOL ${token.mint === SOL_MINT ? 'of it' : 'on top'} goes to the fee balance, which pays the network fees when you spend from your private balance. Only early top-ups do this.`}
        </Notice>
      ) : null}
      {planError ? (
        <Notice kind="error" title="Can't send this">
          {planError}
        </Notice>
      ) : null}
      {deposit.isError ? (
        <Notice kind="error" title="Not topped up">
          {isWalletDeclined(deposit.error)
            ? 'The wallet declined the transaction. Nothing was sent.'
            : formatError(deposit.error)}
        </Notice>
      ) : null}

      <View style={styles.actions}>
        <Button
          busy={deposit.isPending}
          disabled={!plan || isShort}
          onPress={() => {
            if (plan) {
              deposit.mutate({ mint: address(token.mint), network, plan, to })
            }
          }}
        >
          {label}
        </Button>
        <Footnote icon="eye-outline">
          Anyone can see that your wallet put this amount into your private balance. Tips you pay from it later
          don&apos;t show their amounts.
        </Footnote>
      </View>
      <PricesUiAttribution />
    </Screen>
  )
}

const styles = StyleSheet.create({
  actions: {
    gap: 12,
  },
  loading: {
    justifyContent: 'center',
  },
  section: {
    gap: 10,
  },
})

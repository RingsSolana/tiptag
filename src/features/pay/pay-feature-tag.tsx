import { address } from '@solana/kit'
import { getExplorerUrl, useMobileWallet } from '@wallet-ui/react-native-kit'
import * as Linking from 'expo-linking'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { CenterBlock } from '@/components/center-block'
import { Chip } from '@/components/chip'
import { Footnote } from '@/components/footnote'
import { Notice } from '@/components/notice'
import { Screen } from '@/components/screen'
import { Label, Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useRingsRoot } from '@/features/keys/data-access/use-rings-root'
import { ringsAccountSeed } from '@/features/keys/util/derive-keys'
import { useDeposit } from '@/features/pay/data-access/use-deposit'
import { useDepositPlan } from '@/features/pay/data-access/use-deposit-plan'
import { usePrivateTip } from '@/features/pay/data-access/use-private-tip'
import { PayUiAmounts } from '@/features/pay/ui/pay-ui-amounts'
import { PayUiHeader } from '@/features/pay/ui/pay-ui-header'
import { PayUiTokenList } from '@/features/pay/ui/pay-ui-token-list'
import { NATIVE_SOL, SOL_MINT } from '@/features/prices/data-access/known-tokens'
import { useFiatQuote } from '@/features/prices/data-access/use-fiat-quote'
import { PricesUiAttribution } from '@/features/prices/ui/prices-ui-attribution'
import { formatFiat, formatUnits } from '@/features/prices/util/format'
import { sprNetwork } from '@/features/spr/data-access/spr-client'
import { usePrivateTokens } from '@/features/spr/data-access/use-private-tokens'
import { MIN_FEE_BALANCE } from '@/features/spr/util/private-transfer'
import { tagFromParams, type TagLink, type TagLinkParams } from '@/features/tag/util/tag-link'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { formatError } from '@/features/wallet/util/format-error'
import { isWalletDeclined } from '@/features/wallet/util/is-wallet-declined'

type Source = 'private' | 'wallet'

export function PayFeatureTag() {
  const router = useRouter()
  const tag = tagFromParams(useLocalSearchParams<TagLinkParams>())

  if (!tag) {
    return (
      <Screen fill>
        <CenterBlock icon="link-outline" title="Not a Tip Tag link" tone="danger">
          This link is missing the tag&apos;s private address. Ask the owner for a fresh QR code.
        </CenterBlock>
        <Button icon="qr-code-outline" kind="secondary" onPress={() => router.replace('/scan')}>
          Scan a QR code
        </Button>
      </Screen>
    )
  }

  return <PayFeatureTagForm tag={tag} />
}

function PayFeatureTagForm({ tag }: { tag: TagLink }) {
  const router = useRouter()
  const { account } = useMobileWallet()
  const { cluster, setCluster } = useAppCluster()
  const network = sprNetwork(cluster.id)
  const keys = useRingsRoot()
  const [selected, setSelected] = useState(tag.amounts[0])
  const [custom, setCustom] = useState('')
  const [source, setSource] = useState<Source>('wallet')
  const [mint, setMint] = useState<string>(SOL_MINT)
  const [privateMint, setPrivateMint] = useState<string>(NATIVE_SOL)
  const [switchError, setSwitchError] = useState<string | null>(null)

  const fiat = custom ? Number(custom.replace(',', '.')) : selected
  const isPrivate = source === 'private'
  const onTagNetwork = tag.network === network
  const deposit = useDepositPlan({ currency: tag.currency, enabled: onTagNetwork, fiat, mint, network, to: tag.to })
  const ringsSeed = keys.root ? ringsAccountSeed(keys.root) : null
  const privateBalance = usePrivateTokens(network, isPrivate && onTagNetwork ? ringsSeed : null)
  const privateQuote = useFiatQuote(
    privateBalance.tokens.map((token) => token.mint),
    tag.currency,
    fiat,
  )
  const sendTip = useDeposit()
  const privateTip = usePrivateTip()

  function reset() {
    sendTip.reset()
    privateTip.reset()
  }

  if (!onTagNetwork) {
    const target = tag.network === 'mainnet' ? 'Mainnet' : 'Devnet'

    return (
      <Screen>
        <PayUiHeader name={tag.name} />
        <Notice kind="warning" title="Wrong network">
          This tag takes tips on {target}, and the app is on {cluster.label}.
        </Notice>
        {switchError ? (
          <Notice kind="error" title="Can't switch">
            {switchError}
          </Notice>
        ) : null}
        <Button
          onPress={() => {
            try {
              setCluster(tag.network === 'mainnet' ? 'solana:mainnet' : 'solana:devnet')
            } catch (error) {
              setSwitchError(formatError(error))
            }
          }}
        >
          {`Switch to ${target}`}
        </Button>
      </Screen>
    )
  }

  const sent = sendTip.data ?? privateTip.data
  if (sent) {
    const explorerUrl = getExplorerUrl({
      network: { id: cluster.id, url: cluster.url },
      path: `/tx/${sent}`,
      provider: 'solana',
    })

    return (
      <Screen fill>
        <CenterBlock icon="checkmark" title="Tip sent" tone="success">
          {privateTip.data
            ? `${formatFiat(fiat, tag.currency)} went into ${tag.name}'s private balance, straight from yours. The amount doesn't show on chain.`
            : `${formatFiat(fiat, tag.currency)} went into ${tag.name}'s private balance.`}
        </CenterBlock>
        <View style={styles.actions}>
          <Button icon="open-outline" kind="secondary" onPress={() => void Linking.openURL(explorerUrl)}>
            View transaction
          </Button>
          <Button onPress={() => router.back()}>Done</Button>
        </View>
      </Screen>
    )
  }

  const privateToken = privateBalance.tokens.find((item) => item.mint === privateMint) ?? privateBalance.tokens[0]
  const privateNeeded = privateToken ? privateQuote.quote(privateToken) : null
  const feeBalance = privateBalance.account.data?.feeBalance
  const noFees = feeBalance !== undefined && feeBalance < MIN_FEE_BALANCE

  const shortOf = isPrivate
    ? privateToken && privateNeeded !== null && privateNeeded > privateToken.amount
      ? privateToken.symbol
      : null
    : deposit.isShort
      ? deposit.token.symbol
      : null
  const canPay = isPrivate
    ? !!ringsSeed && !!privateToken && privateNeeded !== null && !shortOf && !noFees
    : !!deposit.plan && !shortOf
  const busy = sendTip.isPending || privateTip.isPending
  const priceError = isPrivate ? privateQuote.error : deposit.priceError

  const label = busy
    ? isPrivate
      ? 'Sending privately...'
      : 'Confirm in your wallet...'
    : shortOf
      ? `Not enough ${shortOf}`
      : fiat > 0
        ? `Tip ${formatFiat(fiat, tag.currency)}${isPrivate ? ' privately' : ''}`
        : 'Tip'

  function pay() {
    if (isPrivate) {
      if (ringsSeed && privateToken && privateNeeded !== null) {
        privateTip.mutate({
          amount: privateNeeded,
          asset: address(privateToken.mint),
          network,
          seed: ringsSeed,
          to: tag.to,
        })
      }
    } else if (deposit.plan) {
      sendTip.mutate({ mint: address(deposit.token.mint), network, plan: deposit.plan, to: tag.to })
    }
  }

  return (
    <Screen>
      <PayUiHeader name={tag.name} />
      {priceError ? (
        <Notice detail={formatError(priceError)} kind="error" title="No price right now">
          CoinGecko didn&apos;t answer, so the tip can&apos;t be priced. Try again in a moment.
        </Notice>
      ) : null}

      <PayUiAmounts
        amounts={tag.amounts}
        currency={tag.currency}
        custom={custom}
        onCustomChange={(value) => {
          setCustom(value)
          reset()
        }}
        onSelect={(value) => {
          setSelected(value)
          reset()
        }}
        selected={selected}
      />

      <View style={styles.section}>
        <Label>Pay with</Label>
        {account ? (
          <>
            <View style={styles.sources}>
              <Chip
                disabled={busy}
                onPress={() => {
                  setSource('wallet')
                  reset()
                }}
                selected={!isPrivate}
              >
                Wallet
              </Chip>
              <Chip
                disabled={busy}
                onPress={() => {
                  setSource('private')
                  reset()
                }}
                selected={isPrivate}
              >
                Private balance
              </Chip>
            </View>
            {!isPrivate ? (
              <PayUiTokenList
                onSelect={(value) => {
                  setMint(value)
                  reset()
                }}
                quote={deposit.quote}
                selected={deposit.token.mint}
                tokens={deposit.list}
              />
            ) : !keys.root ? (
              <Card>
                <Text color={colors.text2} size={14}>
                  Unlock your private balance first. Your wallet signs one message; it isn&apos;t a transaction and
                  costs nothing.
                </Text>
                {keys.unlock.isError ? (
                  <Notice kind="error" title="Not unlocked">
                    {isWalletDeclined(keys.unlock.error)
                      ? "The wallet didn't sign. Nothing changed; try again when you're ready."
                      : formatError(keys.unlock.error)}
                  </Notice>
                ) : null}
                <Button
                  busy={keys.unlock.isPending}
                  icon="key-outline"
                  kind="secondary"
                  onPress={() => keys.unlock.mutate()}
                >
                  {keys.unlock.isPending ? 'Waiting for the wallet...' : 'Sign to unlock'}
                </Button>
              </Card>
            ) : privateBalance.account.isError ? (
              <Notice detail={formatError(privateBalance.account.error)} kind="error" title="Could not read it">
                The network didn&apos;t answer. Try again in a moment.
              </Notice>
            ) : !privateBalance.account.data ? (
              <ActivityIndicator color={colors.text2} style={styles.loading} />
            ) : privateBalance.tokens.length ? (
              <PayUiTokenList
                onSelect={(value) => {
                  setPrivateMint(value)
                  reset()
                }}
                quote={privateQuote.quote}
                selected={privateToken?.mint ?? ''}
                tokens={privateBalance.tokens}
              />
            ) : (
              <Card>
                <Text color={colors.text2} size={14}>
                  Your private balance is empty. Top it up from your wallet, or move tips into it from your tags.
                </Text>
                <Button icon="add-circle-outline" kind="secondary" onPress={() => router.push('/top-up')}>
                  Top up
                </Button>
              </Card>
            )}
            {network === 'devnet' ? (
              <Footnote>Devnet SOL is priced like real SOL so the numbers look right.</Footnote>
            ) : null}
          </>
        ) : (
          <Card>
            <Text color={colors.text2} size={14}>
              Connect a wallet to see the tokens you can tip with.
            </Text>
          </Card>
        )}
      </View>

      {!isPrivate && deposit.plan && deposit.plan.float > 0n ? (
        <Notice>
          {`${formatUnits(deposit.plan.float, 9, 4)} SOL ${deposit.token.mint === SOL_MINT ? 'of it' : 'on top'} tops up the tag's fee balance, which pays for moving tips later. Only early tips do this.`}
        </Notice>
      ) : null}
      {isPrivate && noFees && privateBalance.tokens.length ? (
        <Notice kind="warning" title="No SOL for fees">
          Your private balance pays a small network fee from its fee balance, which is empty. A top-up refills it.
        </Notice>
      ) : null}
      {!isPrivate && deposit.planError ? (
        <Notice kind="error" title="Can't send this">
          {deposit.planError}
        </Notice>
      ) : null}
      {sendTip.isError ? (
        <Notice kind="error" title="Tip not sent">
          {isWalletDeclined(sendTip.error)
            ? 'The wallet declined the transaction. Nothing was sent.'
            : formatError(sendTip.error)}
        </Notice>
      ) : null}
      {privateTip.isError ? (
        <Notice detail={formatError(privateTip.error)} kind="error" title="Tip not sent">
          Nothing left your private balance.
        </Notice>
      ) : null}

      <View style={styles.actions}>
        {account ? (
          <Button busy={busy} disabled={!canPay} onPress={pay}>
            {label}
          </Button>
        ) : (
          <WalletUiConnectButton>Connect wallet to tip</WalletUiConnectButton>
        )}
        {isPrivate ? (
          <Footnote icon="eye-outline">
            The amount and the token stay hidden. Anyone can still see that your private balance paid this tag, and your
            private balance is tied to the wallets that topped it up.
          </Footnote>
        ) : (
          <Footnote icon="eye-outline">
            Anyone can see that your wallet sent this amount to this tag. The tag is a private address, not the
            owner&apos;s wallet, so it doesn&apos;t say who you tipped.
          </Footnote>
        )}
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
    paddingVertical: 24,
  },
  section: {
    gap: 10,
  },
  sources: {
    flexDirection: 'row',
    gap: 8,
  },
})

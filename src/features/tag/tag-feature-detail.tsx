import Ionicons from '@expo/vector-icons/Ionicons'
import type { Address } from '@solana/kit'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Stack, useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, Share, StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { CenterBlock } from '@/components/center-block'
import { Notice } from '@/components/notice'
import { Screen } from '@/components/screen'
import { Label, Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useRingsRoot } from '@/features/keys/data-access/use-rings-root'
import { KeysFeatureUnlock } from '@/features/keys/keys-feature-unlock'
import { ringsAccountSeed, tagSeed } from '@/features/keys/util/derive-keys'
import { NATIVE_SOL } from '@/features/prices/data-access/known-tokens'
import { PricesUiAttribution } from '@/features/prices/ui/prices-ui-attribution'
import { formatUnits } from '@/features/prices/util/format'
import { sprNetwork, type SprNetwork } from '@/features/spr/data-access/spr-client'
import { usePrivateAccount } from '@/features/spr/data-access/use-private-account'
import { SprUiBalanceRow } from '@/features/spr/ui/spr-ui-balance-row'
import { MIN_FEE_BALANCE } from '@/features/spr/util/private-transfer'
import { privateAddressOf } from '@/features/spr/util/shielded-account'
import { removeTag, useTags, type StoredTag } from '@/features/tag/data-access/tag-store'
import { useCashOut, useMoveTips, type MoveStep } from '@/features/tag/data-access/use-move-tips'
import { TagUiMoveProgress } from '@/features/tag/ui/tag-ui-move-progress'
import { TagUiQr } from '@/features/tag/ui/tag-ui-qr'
import { TagUiTipRow } from '@/features/tag/ui/tag-ui-tip-row'
import { createTagLink, parseTagLink, tagLinkParams } from '@/features/tag/util/tag-link'
import { formatError } from '@/features/wallet/util/format-error'

const PRIVACY_NOTES = [
  "A tip from a wallet shows its amount and the tipper's wallet. A tip from a private balance hides the amount. The number of tips is public either way.",
  'Nothing ties the tag to your wallet. Moving tips to your private balance hides the amounts, though the move links this tag to that balance.',
  'Cashing out to your wallet links the tag to that wallet.',
]

export function TagFeatureDetail({ index }: { index: number }) {
  const { account } = useMobileWallet()
  const { cluster } = useAppCluster()
  const network = sprNetwork(cluster.id)
  const { isLoading, root } = useRingsRoot()
  const tag = useTags(account?.address, network).find((item) => item.index === index)

  if (!account || isLoading) {
    return (
      <Screen fill style={styles.loading}>
        <ActivityIndicator color={colors.text2} />
      </Screen>
    )
  }

  if (!root) {
    return <KeysFeatureUnlock />
  }

  if (!tag) {
    return (
      <Screen fill>
        <CenterBlock icon="pricetag-outline" title="No such tag" tone="danger">
          It may belong to another wallet or network.
        </CenterBlock>
      </Screen>
    )
  }

  return <TagFeatureDetailView network={network} root={root} tag={tag} wallet={account.address} />
}

function TagFeatureDetailView({
  network,
  root,
  tag,
  wallet,
}: {
  network: SprNetwork
  root: Uint8Array
  tag: StoredTag
  wallet: Address
}) {
  const router = useRouter()
  const seed = tagSeed(root, tag.index)
  const link = createTagLink({
    amounts: tag.amounts,
    currency: tag.currency,
    name: tag.name,
    network,
    to: privateAddressOf(seed),
  })
  const [moveStep, setMoveStep] = useState<MoveStep>('prove')

  const account = usePrivateAccount(network, seed)
  const { refetch: refetchTips } = account
  // Tips come in from other phones, so look again whenever the owner comes back here.
  useFocusEffect(
    useCallback(() => {
      void refetchTips({ cancelRefetch: false })
    }, [refetchTips]),
  )
  const ringsSeed = ringsAccountSeed(root)
  const move = useMoveTips({ network, onStep: setMoveStep, ringsSeed, tagSeed: seed })
  const cashOut = useCashOut({ network, ringsSeed, tagSeed: seed, wallet })

  const tips = account.data?.transactions.filter((item) => item.direction === 'inbound') ?? []
  const balances = account.data?.balances.filter((balance) => balance.amount > 0n) ?? []
  const feeBalance = account.data?.feeBalance
  const hasSol = balances.some((balance) => balance.mint === NATIVE_SOL)
  const isBusy = move.isPending || cashOut.isPending

  function tryIt() {
    const parsed = parseTagLink(link)
    if (parsed) {
      router.push({ params: tagLinkParams(parsed), pathname: '/pay' })
    }
  }

  function confirmCashOut() {
    Alert.alert(
      'Cash out to your wallet?',
      'This sends the SOL tips straight to your wallet, which ties this tag to it on chain.',
      [
        { style: 'cancel', text: 'Cancel' },
        {
          onPress: () => {
            move.reset()
            cashOut.mutate()
          },
          text: 'Cash out',
        },
      ],
    )
  }

  function confirmRemove() {
    Alert.alert('Remove this tag?', 'It disappears from this phone. Its QR code and link stop being useful.', [
      { style: 'cancel', text: 'Keep' },
      {
        onPress: () => {
          removeTag(wallet, network, tag.index)
          router.back()
        },
        style: 'destructive',
        text: 'Remove',
      },
    ])
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: tag.name }} />

      <Card style={styles.qrCard}>
        <TagUiQr value={link} />
        <Text color={colors.text2} size={14} style={styles.center}>
          Scan to tip {tag.name}. Works with any Solana wallet through the Tip Tag app.
        </Text>
        <View style={styles.pair}>
          <Button
            icon="share-social-outline"
            kind="secondary"
            onPress={() => void Share.share({ message: link })}
            style={styles.flex}
          >
            Share link
          </Button>
          <Button icon="heart-outline" kind="secondary" onPress={tryIt} style={styles.flex}>
            Try it
          </Button>
        </View>
      </Card>

      <Card style={styles.tipsCard}>
        <View style={styles.row}>
          <Text size={18} style={styles.flex} weight={600}>
            Tips
          </Text>
          <Pressable
            accessibilityLabel="Refresh tips"
            accessibilityRole="button"
            disabled={account.isFetching}
            onPress={() => void account.refetch()}
            style={styles.refresh}
          >
            {account.isFetching ? (
              <ActivityIndicator color={colors.text} size={18} />
            ) : (
              <Ionicons color={colors.text2} name="refresh-outline" size={20} />
            )}
          </Pressable>
        </View>
        {account.isError ? (
          <Notice detail={formatError(account.error)} kind="error" title="Could not read tips">
            The network didn&apos;t answer. Tap refresh to try again.
          </Notice>
        ) : account.data ? (
          <>
            <View style={styles.onTag}>
              <Label>On this tag</Label>
              {balances.length ? (
                <View>
                  {balances.map((balance, index) => (
                    <SprUiBalanceRow
                      amount={balance.amount}
                      currency={tag.currency}
                      key={balance.mint}
                      last={index === balances.length - 1}
                      mint={balance.mint}
                    />
                  ))}
                </View>
              ) : (
                <Text color={colors.muted} size={14} style={styles.empty}>
                  Nothing waiting on this tag.
                </Text>
              )}
            </View>
            {tips.length ? (
              <View style={styles.tipList}>
                <Label>Tips</Label>
                <View>
                  {tips.map((tip, index) => (
                    <TagUiTipRow
                      currency={tag.currency}
                      key={`${tip.id.signature}:${tip.id.index}`}
                      last={index === tips.length - 1}
                      tip={tip}
                    />
                  ))}
                </View>
              </View>
            ) : null}
            {feeBalance !== undefined ? (
              <Text color={colors.muted} size={12} tabular>
                Fee balance {formatUnits(feeBalance, 9, 4)} SOL
                {feeBalance < MIN_FEE_BALANCE ? ', your private balance covers fees for now' : ''}
              </Text>
            ) : null}
          </>
        ) : null}
      </Card>

      <Card>
        <View style={styles.intro}>
          <Text size={18} weight={600}>
            Collect
          </Text>
          <Text color={colors.text2} size={13}>
            Move tips to your private balance, where their amounts stay hidden, or cash out to the connected wallet.
          </Text>
        </View>
        {move.isSuccess ? (
          <Notice kind="success" title="Moved">
            The tips are in your private balance.
          </Notice>
        ) : null}
        {move.isError ? (
          <Notice detail={formatError(move.error)} kind="error" title="Not moved">
            The move didn&apos;t go through. The tips are still on the tag.
          </Notice>
        ) : null}
        {cashOut.isSuccess ? (
          <Notice kind="success" title="Cashed out">
            The SOL tips are in your wallet.
          </Notice>
        ) : null}
        {cashOut.isError ? (
          <Notice detail={formatError(cashOut.error)} kind="error" title="Not cashed out">
            The transaction failed. The tips are still on the tag.
          </Notice>
        ) : null}
        {move.isPending ? (
          <TagUiMoveProgress step={moveStep} />
        ) : (
          <Button
            disabled={!balances.length || isBusy}
            icon="arrow-down-circle-outline"
            onPress={() => {
              cashOut.reset()
              move.mutate()
            }}
          >
            Move to private balance
          </Button>
        )}
        <Button
          busy={cashOut.isPending}
          disabled={!hasSol || isBusy}
          icon="wallet-outline"
          kind="secondary"
          onPress={confirmCashOut}
        >
          {cashOut.isPending ? 'Cashing out...' : 'Cash out SOL to wallet'}
        </Button>
      </Card>

      <Card style={styles.privacyCard}>
        <View style={styles.privacyTitle}>
          <Ionicons color={colors.text2} name="eye-outline" size={18} />
          <Text size={18} weight={600}>
            What others can see
          </Text>
        </View>
        <View style={styles.notes}>
          {PRIVACY_NOTES.map((note) => (
            <View key={note} style={styles.note}>
              <View style={styles.bullet} />
              <Text color={colors.text2} size={14} style={styles.flex}>
                {note}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      {balances.length ? (
        <Button disabled kind="danger" style={styles.removeLong}>
          Move the tips out to remove this tag
        </Button>
      ) : (
        <Button disabled={!account.data} icon="trash-outline" kind="danger" onPress={confirmRemove}>
          Remove tag
        </Button>
      )}
      <PricesUiAttribution />
    </Screen>
  )
}

const styles = StyleSheet.create({
  bullet: {
    backgroundColor: colors.faint,
    borderRadius: 3,
    height: 6,
    marginTop: 7,
    width: 6,
  },
  center: {
    textAlign: 'center',
  },
  empty: {
    paddingVertical: 6,
  },
  flex: {
    flex: 1,
  },
  intro: {
    gap: 6,
  },
  loading: {
    justifyContent: 'center',
  },
  note: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  notes: {
    gap: 12,
  },
  onTag: {
    gap: 6,
  },
  pair: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 8,
  },
  privacyCard: {
    gap: 14,
  },
  privacyTitle: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  qrCard: {
    alignItems: 'center',
    gap: 16,
    padding: 20,
  },
  // A full-size tap target that doesn't grow the header row.
  refresh: {
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    marginRight: -12,
    marginVertical: -12,
    width: 48,
  },
  removeLong: {
    paddingHorizontal: 16,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  tipList: {
    gap: 2,
  },
  tipsCard: {
    gap: 16,
  },
})

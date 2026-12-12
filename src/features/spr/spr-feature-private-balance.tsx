import Ionicons from '@expo/vector-icons/Ionicons'
import type { Address } from '@solana/kit'
import { useQueryClient } from '@tanstack/react-query'
import * as Linking from 'expo-linking'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback } from 'react'
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Notice } from '@/components/notice'
import { RingsMark } from '@/components/rings-mark'
import { Label, Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useRingsRoot } from '@/features/keys/data-access/use-rings-root'
import { ringsAccountSeed } from '@/features/keys/util/derive-keys'
import { formatUnits } from '@/features/prices/util/format'
import type { SprNetwork } from '@/features/spr/data-access/spr-client'
import { privateAccountKey, usePrivateAccount } from '@/features/spr/data-access/use-private-account'
import { usePrivateCashOut } from '@/features/spr/data-access/use-private-cash-out'
import { SprUiBalanceRow } from '@/features/spr/ui/spr-ui-balance-row'
import { accountAddress } from '@/features/spr/util/shielded-account'
import { MIN_FEE_BALANCE } from '@/features/spr/util/private-transfer'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { formatError } from '@/features/wallet/util/format-error'
import { isWalletDeclined } from '@/features/wallet/util/is-wallet-declined'

export function SprFeaturePrivateBalance({
  currency = 'usd',
  network,
  wallet,
}: {
  currency?: string
  network: SprNetwork
  wallet: Address
}) {
  const { isLoading, root, unlock } = useRingsRoot()

  if (root) {
    return <PrivateBalance currency={currency} network={network} root={root} wallet={wallet} />
  }

  // Saved keys are still loading from secure storage.
  if (isLoading) {
    return (
      <Card>
        <PrivateBalanceTitle busy />
      </Card>
    )
  }

  return (
    <Card>
      <PrivateBalanceTitle />
      <Text color={colors.text2} size={13}>
        Unlock to see it. Your wallet signs one message; it isn&apos;t a transaction and costs nothing.
      </Text>
      {unlock.isError ? (
        <Notice kind="error" title="Not unlocked">
          {isWalletDeclined(unlock.error)
            ? "The wallet didn't sign. Nothing changed; try again when you're ready."
            : formatError(unlock.error)}
        </Notice>
      ) : null}
      <Button busy={unlock.isPending} icon="key-outline" kind="secondary" onPress={() => unlock.mutate()}>
        {unlock.isPending ? 'Waiting for the wallet...' : 'Sign to unlock'}
      </Button>
    </Card>
  )
}

function PrivateBalance({
  currency,
  network,
  root,
  wallet,
}: {
  currency: string
  network: SprNetwork
  root: Uint8Array
  wallet: Address
}) {
  const router = useRouter()
  const seed = ringsAccountSeed(root)
  const account = usePrivateAccount(network, seed)
  const cashOut = usePrivateCashOut({ network, seed, wallet })
  const balances = account.data?.balances.filter((balance) => balance.amount > 0n) ?? []
  const feeBalance = account.data?.feeBalance

  const queryClient = useQueryClient()
  const address = accountAddress(seed)
  // In-app changes invalidate it already; on focus, only refetch if stale.
  useFocusEffect(
    useCallback(() => {
      const queryKey = privateAccountKey(network, address)
      void queryClient.refetchQueries({ exact: true, queryKey, stale: true }, { cancelRefetch: false })
    }, [address, network, queryClient]),
  )

  function confirmCashOut() {
    Alert.alert(
      'Cash out to your wallet?',
      `Everything in your private balance goes to ${ellipsify(wallet, 4)}. The amounts and that wallet show on chain.`,
      [
        { style: 'cancel', text: 'Cancel' },
        { onPress: () => cashOut.mutate(), text: 'Cash out' },
      ],
    )
  }

  return (
    <Card>
      <PrivateBalanceTitle busy={account.isFetching} onRefresh={() => void account.refetch()} />
      <Text color={colors.text2} size={13}>
        Pay tags from here without showing the amount, or cash out to your wallet.
      </Text>
      {account.isError ? (
        <Notice detail={formatError(account.error)} kind="error" title="Could not read it">
          The network didn&apos;t answer. Tap refresh to try again.
        </Notice>
      ) : account.data && !balances.length ? (
        <Text color={colors.muted} size={14} style={styles.empty}>
          Empty for now.
        </Text>
      ) : (
        <View>
          {balances.map((balance, index) => (
            <SprUiBalanceRow
              amount={balance.amount}
              currency={currency}
              key={balance.mint}
              last={index === balances.length - 1}
              mint={balance.mint}
            />
          ))}
        </View>
      )}
      {feeBalance !== undefined ? (
        <Text color={colors.muted} size={12} tabular>
          Fee balance {formatUnits(feeBalance, 9, 4)} SOL
          {feeBalance < MIN_FEE_BALANCE ? ', the next top-up adds some' : ''}
        </Text>
      ) : null}
      {cashOut.isSuccess ? (
        <Notice kind="success" title="Cashed out">
          Your private balance went to your wallet.
        </Notice>
      ) : null}
      {cashOut.isError ? (
        <Notice detail={formatError(cashOut.error)} kind="error" title="Not cashed out">
          Whatever didn&apos;t go through is still in your private balance.
        </Notice>
      ) : null}
      <View style={styles.pair}>
        <Button
          disabled={cashOut.isPending}
          icon="add-circle-outline"
          kind="secondary"
          onPress={() => router.push('/top-up')}
          style={styles.flex}
        >
          Top up
        </Button>
        <Button
          busy={cashOut.isPending}
          disabled={!balances.length}
          icon="wallet-outline"
          kind="secondary"
          onPress={confirmCashOut}
          style={styles.flex}
        >
          {cashOut.isPending ? 'Cashing out...' : 'Cash out'}
        </Button>
      </View>
      <Button
        height={48}
        icon="open-outline"
        kind="ghost"
        onPress={() => void Linking.openURL('https://rings.run')}
        style={styles.link}
      >
        Also opens on rings.run
      </Button>
    </Card>
  )
}

function PrivateBalanceTitle({ busy, onRefresh }: { busy?: boolean; onRefresh?: () => void }) {
  return (
    <View style={styles.title}>
      <RingsMark />
      <Label color={colors.text2} style={styles.flex}>
        Private balance
      </Label>
      {onRefresh ? (
        <Pressable
          accessibilityLabel="Refresh private balance"
          accessibilityRole="button"
          disabled={busy}
          onPress={onRefresh}
          style={styles.refresh}
        >
          {busy ? (
            <ActivityIndicator color={colors.text} size={18} />
          ) : (
            <Ionicons color={colors.text2} name="refresh-outline" size={20} />
          )}
        </Pressable>
      ) : busy ? (
        <ActivityIndicator color={colors.text} size={18} />
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  empty: {
    paddingVertical: 6,
  },
  flex: {
    flex: 1,
  },
  // Pulled into the card's padding so the text lines up with the copy above.
  link: {
    alignSelf: 'flex-start',
    marginBottom: -8,
    marginLeft: -12,
    paddingHorizontal: 12,
  },
  pair: {
    flexDirection: 'row',
    gap: 8,
  },
  // A full-size tap target that doesn't grow the header row.
  refresh: {
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    marginRight: -12,
    marginVertical: -16,
    width: 48,
  },
  title: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
})

import Ionicons from '@expo/vector-icons/Ionicons'
import { getExplorerUrl, useMobileWallet, type Account } from '@wallet-ui/react-native-kit'
import * as Linking from 'expo-linking'
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, View } from 'react-native'

import { ListCard } from '@/components/card'
import { CenterBlock } from '@/components/center-block'
import { Notice } from '@/components/notice'
import { Screen } from '@/components/screen'
import { Label, Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useGetTransactionSignatures } from '@/features/wallet/data-access/use-get-transaction-signatures'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { formatError } from '@/features/wallet/util/format-error'

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  month: 'short',
})

export function WalletFeatureActivity() {
  const { account } = useMobileWallet()

  if (!account) {
    return (
      <Screen fill>
        <CenterBlock icon="time-outline" title="No wallet">
          Connect a wallet to see its recent transactions.
        </CenterBlock>
        <WalletUiConnectButton />
      </Screen>
    )
  }

  return <WalletFeatureActivityList account={account} />
}

function WalletFeatureActivityList({ account }: { account: Account }) {
  const { cluster } = useAppCluster()
  const activity = useGetTransactionSignatures(account.address)
  const transactions = activity.data ?? []

  return (
    <Screen
      refreshControl={
        <RefreshControl
          colors={[colors.accent]}
          onRefresh={() => void activity.refetch()}
          progressBackgroundColor={colors.raised}
          refreshing={activity.isRefetching}
        />
      }
    >
      <View style={styles.section}>
        <Label>Recent transactions</Label>
        {activity.isError ? (
          <Notice detail={formatError(activity.error)} kind="error" title="Activity not loaded">
            The network didn&apos;t answer. Pull down to try again.
          </Notice>
        ) : null}
        {transactions.length ? (
          <ListCard>
            {transactions.map((transaction, index) => (
              <Pressable
                accessibilityHint="Opens this transaction in the explorer"
                accessibilityRole="link"
                key={transaction.signature}
                onPress={() =>
                  void Linking.openURL(
                    getExplorerUrl({
                      network: { id: cluster.id, url: cluster.url },
                      path: `/tx/${transaction.signature}`,
                      provider: 'solana',
                    }),
                  )
                }
                style={({ pressed }) => [
                  styles.row,
                  index < transactions.length - 1 && styles.divider,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.flex}>
                  <Text tabular weight={500}>
                    {ellipsify(transaction.signature, 4)}
                  </Text>
                  <Text color={colors.muted} size={12} tabular>
                    {transaction.blockTime === null
                      ? `Slot ${transaction.slot.toLocaleString()}`
                      : timeFormatter.format(new Date(Number(transaction.blockTime) * 1000))}
                  </Text>
                </View>
                <WalletUiStatus failed={!!transaction.err} />
                <Ionicons color={colors.faint} name="open-outline" size={16} />
              </Pressable>
            ))}
          </ListCard>
        ) : activity.isLoading ? (
          <ActivityIndicator color={colors.text2} style={styles.loading} />
        ) : activity.isSuccess ? (
          <Text color={colors.muted} size={14}>
            No transactions on {cluster.label} yet.
          </Text>
        ) : null}
      </View>
    </Screen>
  )
}

function WalletUiStatus({ failed }: { failed: boolean }) {
  return (
    <View
      style={[
        styles.status,
        failed
          ? { backgroundColor: colors.dangerBg, borderColor: colors.dangerLine }
          : { backgroundColor: colors.successBg, borderColor: colors.successLine },
      ]}
    >
      <Text color={failed ? colors.danger : colors.success} size={12} weight={600}>
        {failed ? 'Failed' : 'Confirmed'}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  divider: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  loading: {
    paddingVertical: 24,
  },
  pressed: {
    backgroundColor: colors.raised,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    height: 64,
    paddingHorizontal: 16,
  },
  section: {
    gap: 10,
  },
  status: {
    borderRadius: 12,
    borderWidth: 1,
    height: 24,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
})

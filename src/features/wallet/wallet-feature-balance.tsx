import Ionicons from '@expo/vector-icons/Ionicons'
import type { Account } from '@wallet-ui/react-native-kit'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'

import { Card } from '@/components/card'
import { Notice } from '@/components/notice'
import { Label, Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { SOL_MINT } from '@/features/prices/data-access/known-tokens'
import { useTokenAmount } from '@/features/prices/data-access/use-token-amount'
import { formatUnits } from '@/features/prices/util/format'
import { sprNetwork } from '@/features/spr/data-access/spr-client'
import { useTags } from '@/features/tag/data-access/tag-store'
import { useGetBalance } from '@/features/wallet/data-access/use-get-balance'
import { formatError } from '@/features/wallet/util/format-error'

export function WalletFeatureBalance({ account }: { account: Account }) {
  const { cluster } = useAppCluster()
  const balance = useGetBalance(account.address)
  const lamports = balance.data?.value
  // No currency setting, so go with the first tag's.
  const currency = useTags(account.address, sprNetwork(cluster.id))[0]?.currency ?? 'usd'
  const { fiat } = useTokenAmount(SOL_MINT, lamports ?? 0n, currency)

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Label style={styles.flex}>SOL balance</Label>
        <Pressable
          accessibilityLabel="Refresh balance"
          accessibilityRole="button"
          disabled={balance.isFetching}
          onPress={() => void balance.refetch()}
          style={styles.refresh}
        >
          {balance.isFetching ? (
            <ActivityIndicator color={colors.text} size={18} />
          ) : (
            <Ionicons color={colors.text2} name="refresh-outline" size={20} />
          )}
        </Pressable>
      </View>
      <View style={styles.amount}>
        <Text size={34} tabular weight={500}>
          {lamports === undefined ? '—' : `${formatUnits(lamports, 9, 4)} SOL`}
        </Text>
        {lamports !== undefined && fiat ? (
          <Text color={colors.text2} tabular>
            {fiat}
          </Text>
        ) : null}
      </View>
      {balance.isError ? (
        <Notice detail={formatError(balance.error)} kind="error" title="Balance not loaded">
          The network didn&apos;t answer. Tap refresh to try again.
        </Notice>
      ) : null}
    </Card>
  )
}

const styles = StyleSheet.create({
  amount: {
    gap: 4,
  },
  card: {
    gap: 14,
  },
  flex: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  refresh: {
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    marginRight: -12,
    marginVertical: -16,
    width: 48,
  },
})

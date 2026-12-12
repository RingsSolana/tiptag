import { useQuery } from '@tanstack/react-query'
import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useTokenAmount } from '@/features/prices/data-access/use-token-amount'
import type { SyncedAccount } from '@/features/spr/util/sync-account'

type Tip = SyncedAccount['transactions'][number]

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  month: 'short',
})

export function TagUiTipRow({ currency, last, tip }: { currency: string; last?: boolean; tip: Tip }) {
  const { client, cluster } = useAppCluster()
  const { fiat, text } = useTokenAmount(tip.asset, tip.amount, currency)
  const blockTime = useQuery({
    queryFn: async () => await client.rpc.getBlockTime(tip.id.slot).send(),
    queryKey: ['block-time', cluster.id, tip.id.slot.toString()],
    staleTime: Infinity,
  })
  const time = blockTime.data ? timeFormatter.format(new Date(Number(blockTime.data) * 1000)) : 'Received'

  return (
    <View style={[styles.row, !last && styles.divider]}>
      <View style={styles.amounts}>
        <Text style={styles.amount} tabular weight={500}>
          {text}
        </Text>
        {fiat ? (
          <Text color={colors.text2} tabular>
            {fiat}
          </Text>
        ) : null}
      </View>
      <Text color={colors.muted} size={12} tabular>
        {tip.kind === 'privateTransfer' ? `${time} · sent privately` : time}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  amount: {
    flex: 1,
  },
  amounts: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  divider: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  row: {
    gap: 4,
    paddingVertical: 12,
  },
})

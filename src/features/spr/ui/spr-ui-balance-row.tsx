import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useTokenAmount } from '@/features/prices/data-access/use-token-amount'

export function SprUiBalanceRow({
  amount,
  currency,
  last,
  mint,
}: {
  amount: bigint
  currency: string
  last?: boolean
  mint: string
}) {
  const { fiat, text } = useTokenAmount(mint, amount, currency)

  return (
    <View style={[styles.row, !last && styles.divider]}>
      <Text tabular weight={500}>
        {text}
      </Text>
      {fiat ? (
        <Text color={colors.text2} tabular>
          {fiat}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  divider: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    height: 44,
    justifyContent: 'space-between',
  },
})

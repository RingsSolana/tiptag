import { StyleSheet, View } from 'react-native'

import { Chip } from '@/components/chip'
import { Label } from '@/components/text'
import { TextField } from '@/components/text-field'
import { currencySymbol, formatFiatShort } from '@/features/prices/util/format'

export function PayUiAmounts({
  amounts,
  currency,
  custom,
  onCustomChange,
  onSelect,
  selected,
}: {
  amounts: number[]
  currency: string
  custom: string
  onCustomChange(value: string): void
  onSelect(amount: number): void
  selected: number
}) {
  const code = currency.toUpperCase()

  return (
    <View style={styles.section}>
      <Label>Amount in {code}</Label>
      <View style={styles.chips}>
        {amounts.map((amount) => (
          <Chip
            key={amount}
            onPress={() => {
              onCustomChange('')
              onSelect(amount)
            }}
            selected={!custom && amount === selected}
            size="large"
          >
            {formatFiatShort(amount, currency)}
          </Chip>
        ))}
      </View>
      <TextField
        keyboardType="decimal-pad"
        onChangeText={(value) => onCustomChange(value.replace(/[^0-9.,]/g, ''))}
        placeholder={`Other amount (${code})`}
        prefix={currencySymbol(currency)}
        value={custom}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    gap: 8,
  },
  section: {
    gap: 10,
  },
})

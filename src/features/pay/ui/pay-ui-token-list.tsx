import Ionicons from '@expo/vector-icons/Ionicons'
import { Image, Pressable, StyleSheet, View } from 'react-native'

import { Text } from '@/components/text'
import { colors } from '@/components/theme'
import type { PayToken } from '@/features/pay/data-access/use-pay-tokens'
import { formatUnits } from '@/features/prices/util/format'

export function PayUiTokenList({
  onSelect,
  quote,
  selected,
  tokens,
}: {
  onSelect(mint: string): void
  // How much of each token the chosen amount takes, when there's a price for it.
  quote: (token: PayToken) => bigint | null
  selected: string
  tokens: PayToken[]
}) {
  return (
    <View style={styles.list}>
      {tokens.map((token) => {
        const isSelected = token.mint === selected
        const needed = quote(token)
        const isShort = needed !== null && needed > token.amount

        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            key={token.mint}
            onPress={() => onSelect(token.mint)}
            style={[styles.row, isSelected && styles.selected, isShort && styles.short]}
          >
            <PayUiTokenImage symbol={token.symbol} uri={token.image} />
            <View style={styles.name}>
              <Text numberOfLines={1} weight={600}>
                {token.symbol}
              </Text>
              <Text color={colors.muted} size={12} tabular>
                You have {formatUnits(token.amount, token.decimals, 4)}
              </Text>
            </View>
            <View style={styles.amount}>
              <Text tabular weight={500}>
                {needed === null ? '—' : formatUnits(needed, token.decimals, 4)}
              </Text>
              <Text color={colors.muted} size={12}>
                {isShort ? 'Not enough' : token.symbol}
              </Text>
            </View>
            <Ionicons
              color={isSelected ? colors.accent : colors.faint}
              name={isSelected ? 'radio-button-on' : 'radio-button-off'}
              size={20}
            />
          </Pressable>
        )
      })}
    </View>
  )
}

// The first letter sits underneath, so a slow or missing picture still shows something.
function PayUiTokenImage({ symbol, uri }: { symbol: string; uri?: string }) {
  return (
    <View style={styles.image}>
      <View style={[styles.picture, styles.letter]}>
        <Text color={colors.text2} size={14} weight={600}>
          {symbol.charAt(0)}
        </Text>
      </View>
      {uri ? <Image source={{ uri }} style={styles.picture} /> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  amount: {
    alignItems: 'flex-end',
    gap: 2,
  },
  image: {
    height: 36,
    width: 36,
  },
  letter: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.strong,
    borderWidth: 1,
    justifyContent: 'center',
  },
  list: {
    gap: 8,
  },
  name: {
    flex: 1,
    gap: 2,
  },
  picture: {
    borderRadius: 18,
    height: 36,
    left: 0,
    position: 'absolute',
    top: 0,
    width: 36,
  },
  row: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    height: 64,
    paddingHorizontal: 12,
  },
  selected: {
    backgroundColor: colors.accentTint,
    borderColor: colors.accent,
  },
  short: {
    opacity: 0.4,
  },
})

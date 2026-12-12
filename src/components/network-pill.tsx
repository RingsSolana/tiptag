import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/text'
import { colors } from '@/components/theme'

export function NetworkPill({ network }: { network: 'devnet' | 'mainnet' }) {
  const isMainnet = network === 'mainnet'
  const color = isMainnet ? colors.success : colors.warning

  return (
    <View style={[styles.pill, { borderColor: isMainnet ? colors.successLine : colors.warningLine }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text color={color} size={11} style={styles.label} weight={600}>
        {isMainnet ? 'Mainnet' : 'Devnet'}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  dot: {
    borderRadius: 3,
    height: 6,
    width: 6,
  },
  label: {
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  pill: {
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    height: 24,
    paddingHorizontal: 10,
  },
})

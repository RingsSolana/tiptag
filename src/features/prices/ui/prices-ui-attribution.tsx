import * as Linking from 'expo-linking'
import { Pressable, StyleSheet } from 'react-native'

import { Text } from '@/components/text'
import { colors } from '@/components/theme'

export function PricesUiAttribution() {
  return (
    <Pressable
      accessibilityHint="Opens coingecko.com"
      accessibilityRole="link"
      onPress={() => void Linking.openURL('https://www.coingecko.com/en/api')}
      style={styles.footer}
    >
      <Text color={colors.faint} size={12}>
        Prices by{' '}
        <Text color={colors.muted} size={12} weight={600}>
          CoinGecko
        </Text>
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  footer: {
    alignItems: 'center',
    paddingVertical: 4,
  },
})

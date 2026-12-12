import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/text'
import { colors } from '@/components/theme'

export function PayUiHeader({ name }: { name: string }) {
  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <Ionicons color={colors.accentText} name="pricetag-outline" size={20} />
        </View>
        <Text numberOfLines={2} size={22} style={styles.name} weight={600}>
          {name}
        </Text>
      </View>
      <Text color={colors.text2} size={14}>
        A private tip jar. Your tip goes to a private address, not to the owner&apos;s wallet.
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  header: {
    gap: 12,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.accentTint,
    borderColor: colors.accentLine,
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  name: {
    flex: 1,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
})

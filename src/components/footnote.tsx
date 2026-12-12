import Ionicons from '@expo/vector-icons/Ionicons'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import type { IconName } from '@/components/button'
import { Text } from '@/components/text'
import { colors } from '@/components/theme'

export function Footnote({ children, icon = 'information-circle-outline' }: { children: ReactNode; icon?: IconName }) {
  return (
    <View style={styles.row}>
      <Ionicons color={colors.muted} name={icon} size={14} style={styles.icon} />
      <Text color={colors.muted} size={12} style={styles.text}>
        {children}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  icon: {
    marginTop: 1,
  },
  row: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 6,
  },
  text: {
    flex: 1,
  },
})

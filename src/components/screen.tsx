import type { PropsWithChildren, ReactElement } from 'react'
import { ScrollView, StyleSheet, type RefreshControlProps, type StyleProp, type ViewStyle } from 'react-native'

import { colors } from '@/components/theme'

type ScreenProps = PropsWithChildren<{
  // Stretches the content to the screen's height, for a centred block with its actions at the bottom.
  fill?: boolean
  refreshControl?: ReactElement<RefreshControlProps>
  style?: StyleProp<ViewStyle>
}>

export function Screen({ children, fill, refreshControl, style }: ScreenProps) {
  return (
    <ScrollView
      contentContainerStyle={[styles.content, fill && styles.fill, style]}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
      style={styles.screen}
    >
      {children}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingBottom: 24,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  fill: {
    flexGrow: 1,
  },
  screen: {
    backgroundColor: colors.bg,
    flex: 1,
  },
})

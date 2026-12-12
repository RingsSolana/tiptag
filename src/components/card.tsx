import { StyleSheet, View, type ViewProps } from 'react-native'

import { colors } from '@/components/theme'

export function Card({ style, ...props }: ViewProps) {
  return <View style={[styles.card, style]} {...props} />
}

// For rows that run edge to edge and bring their own padding.
export function ListCard({ style, ...props }: ViewProps) {
  return <View style={[styles.card, styles.list, style]} {...props} />
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    padding: 16,
  },
  list: {
    gap: 0,
    overflow: 'hidden',
    padding: 0,
  },
})

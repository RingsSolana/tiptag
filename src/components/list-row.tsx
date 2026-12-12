import Ionicons from '@expo/vector-icons/Ionicons'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import type { IconName } from '@/components/button'
import { Text } from '@/components/text'
import { colors } from '@/components/theme'

export function ListRow({
  divider,
  icon,
  onPress,
  right,
  subtitle,
  title,
}: {
  divider?: boolean
  icon?: IconName
  onPress?: () => void
  right?: ReactNode
  subtitle?: string
  title: string
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, divider && styles.divider, pressed && styles.pressed]}
    >
      {icon ? (
        <View style={styles.icon}>
          <Ionicons color={colors.text2} name={icon} size={18} />
        </View>
      ) : null}
      <View style={styles.titles}>
        <Text numberOfLines={1} weight={500}>
          {title}
        </Text>
        {subtitle ? (
          <Text color={colors.muted} numberOfLines={1} size={13} tabular>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      <Ionicons color={colors.faint} name="chevron-forward" size={18} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  divider: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  pressed: {
    backgroundColor: colors.raised,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 16,
  },
  titles: {
    flex: 1,
    gap: 2,
  },
})

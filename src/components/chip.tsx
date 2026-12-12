import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'

import { Text } from '@/components/text'
import { colors } from '@/components/theme'

interface ChipProps extends Omit<PressableProps, 'children' | 'style'> {
  children: string
  selected?: boolean
  size?: 'large' | 'medium'
  style?: StyleProp<ViewStyle>
}

export function Chip({ children, selected = false, size = 'medium', style, ...props }: ChipProps) {
  const large = size === 'large'

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, large ? styles.large : styles.medium, selected && styles.selected, style]}
      {...props}
    >
      {large ? (
        <Text size={18} tabular weight={600}>
          {children}
        </Text>
      ) : (
        <Text color={selected ? colors.text : colors.text2} size={14} style={styles.code} weight={600}>
          {children}
        </Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.strong,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
  },
  code: {
    letterSpacing: 0.6,
  },
  large: {
    borderRadius: 26,
    height: 52,
  },
  medium: {
    borderRadius: 24,
    height: 48,
  },
  selected: {
    backgroundColor: colors.accentTint,
    borderColor: colors.accent,
  },
})

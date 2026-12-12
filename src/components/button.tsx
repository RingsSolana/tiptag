import Ionicons from '@expo/vector-icons/Ionicons'
import type { ComponentProps } from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native'

import { Text } from '@/components/text'
import { colors } from '@/components/theme'

export type IconName = ComponentProps<typeof Ionicons>['name']

type Kind = 'danger' | 'ghost' | 'primary' | 'secondary'

const looks = {
  danger: { background: colors.dangerBg, border: colors.dangerLine, pressed: '#2A1512', text: colors.danger },
  ghost: { background: 'transparent', border: 'transparent', pressed: colors.raised, text: colors.text },
  primary: { background: colors.accent, border: colors.accent, pressed: colors.accentPressed, text: colors.onAccent },
  secondary: { background: 'transparent', border: colors.strong, pressed: colors.raised, text: colors.text },
}

const disabledLooks = {
  danger: { background: colors.surface, border: colors.border, pressed: colors.surface, text: colors.faint },
  ghost: { background: 'transparent', border: 'transparent', pressed: 'transparent', text: colors.faint },
  primary: { background: colors.disabledBg, border: colors.border, pressed: colors.disabledBg, text: colors.faint },
  secondary: { background: 'transparent', border: colors.border, pressed: 'transparent', text: colors.faint },
}

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  busy?: boolean
  children: string
  height?: number
  icon?: IconName
  kind?: Kind
  style?: StyleProp<ViewStyle>
}

export function Button({
  busy = false,
  children,
  disabled = false,
  height = 52,
  icon,
  kind = 'primary',
  style,
  ...props
}: ButtonProps) {
  const look = disabled && !busy ? disabledLooks[kind] : looks[kind]
  const background = busy ? look.pressed : look.background
  const textColor = busy && (kind === 'ghost' || kind === 'secondary') ? colors.text2 : look.text

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled }}
      disabled={disabled || busy}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed ? look.pressed : background,
          borderColor: look.border,
          borderRadius: height / 2,
          height,
        },
        style,
      ]}
      {...props}
    >
      {busy ? (
        <ActivityIndicator color={kind === 'primary' ? colors.onAccent : look.text} size={18} />
      ) : icon ? (
        <Ionicons color={textColor} name={icon} size={18} />
      ) : null}
      <Text color={textColor} numberOfLines={1} weight={600}>
        {children}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
})

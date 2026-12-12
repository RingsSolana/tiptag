import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native'

import { colors, fontFamily } from '@/components/theme'

const lineHeights = {
  11: 14,
  12: 16,
  13: 18,
  14: 20,
  15: 20,
  16: 22,
  17: 22,
  18: 24,
  22: 28,
  28: 34,
  34: 40,
  40: 44,
}

export interface TextProps extends NativeTextProps {
  color?: string
  size?: keyof typeof lineHeights
  tabular?: boolean
  weight?: 400 | 500 | 600 | 700
}

export function Text({ color = colors.text, size = 15, style, tabular, weight = 400, ...props }: TextProps) {
  return (
    <NativeText
      style={[
        { color, fontFamily, fontSize: size, fontWeight: weight, lineHeight: lineHeights[size] },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
      {...props}
    />
  )
}

export function Label({ color = colors.muted, style, ...props }: TextProps) {
  return (
    <Text
      color={color}
      size={11}
      style={[{ letterSpacing: 1.6, textTransform: 'uppercase' }, style]}
      weight={600}
      {...props}
    />
  )
}

export function Heading({ style, ...props }: TextProps) {
  return <Text size={22} style={[{ letterSpacing: 0.4, textTransform: 'uppercase' }, style]} weight={500} {...props} />
}

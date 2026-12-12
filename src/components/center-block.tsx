import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, View } from 'react-native'

import type { IconName } from '@/components/button'
import { Heading, Text } from '@/components/text'
import { colors } from '@/components/theme'

const tones = {
  danger: { background: colors.dangerBg, border: colors.dangerLine, color: colors.danger },
  default: { background: colors.surface, border: colors.strong, color: colors.text },
  success: { background: colors.successBg, border: colors.successLine, color: colors.success },
}

export function IconCircle({
  background = colors.raised,
  border = colors.strong,
  color = colors.text,
  name,
  size = 56,
}: {
  background?: string
  border?: string
  color?: string
  name: IconName
  size?: number
}) {
  return (
    <View
      style={[
        styles.circle,
        { backgroundColor: background, borderColor: border, borderRadius: size / 2, height: size, width: size },
      ]}
    >
      <Ionicons color={color} name={name} size={Math.round(size * 0.42)} />
    </View>
  )
}

export function CenterBlock({
  children,
  icon,
  title,
  tone = 'default',
}: {
  children: string
  icon: IconName
  title: string
  tone?: keyof typeof tones
}) {
  const look = tones[tone]

  return (
    <View style={styles.fill}>
      <View style={styles.block}>
        <IconCircle background={look.background} border={look.border} color={look.color} name={icon} size={96} />
        <View style={styles.copy}>
          <Heading style={styles.center}>{title}</Heading>
          <Text color={colors.text2} size={14} style={styles.center}>
            {children}
          </Text>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  block: {
    alignItems: 'center',
    gap: 24,
    paddingHorizontal: 8,
  },
  center: {
    textAlign: 'center',
  },
  circle: {
    alignItems: 'center',
    borderWidth: 1,
    justifyContent: 'center',
  },
  copy: {
    alignItems: 'center',
    gap: 8,
  },
  fill: {
    flex: 1,
    justifyContent: 'center',
  },
})

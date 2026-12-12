import Ionicons from '@expo/vector-icons/Ionicons'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import type { IconName } from '@/components/button'
import { Text } from '@/components/text'
import { colors } from '@/components/theme'

type NoticeKind = 'error' | 'info' | 'success' | 'warning'

const kinds: Record<NoticeKind, { background: string; border: string; color: string; icon: IconName }> = {
  error: { background: colors.dangerBg, border: colors.dangerLine, color: colors.danger, icon: 'alert-circle-outline' },
  info: { background: colors.raised, border: colors.strong, color: colors.text2, icon: 'information-circle-outline' },
  success: {
    background: colors.successBg,
    border: colors.successLine,
    color: colors.success,
    icon: 'checkmark-circle-outline',
  },
  warning: { background: colors.warningBg, border: colors.warningLine, color: colors.warning, icon: 'warning-outline' },
}

export function Notice({
  children,
  detail,
  kind = 'info',
  title,
}: {
  children?: ReactNode
  // The raw error, small and selectable, for when the plain words aren't enough.
  detail?: string
  kind?: NoticeKind
  title?: string
}) {
  const look = kinds[kind]

  return (
    <View style={[styles.notice, { backgroundColor: look.background, borderColor: look.border }]}>
      <Ionicons color={look.color} name={look.icon} size={18} style={styles.icon} />
      <View style={styles.body}>
        {title ? (
          <Text size={14} weight={600}>
            {title}
          </Text>
        ) : null}
        {children ? (
          <Text color={colors.text2} size={13}>
            {children}
          </Text>
        ) : null}
        {detail ? (
          <Text color={colors.faint} selectable size={12}>
            {detail}
          </Text>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    gap: 2,
  },
  icon: {
    marginTop: 1,
  },
  notice: {
    alignItems: 'flex-start',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
})

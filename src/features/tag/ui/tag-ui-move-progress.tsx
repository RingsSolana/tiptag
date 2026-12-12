import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { Text } from '@/components/text'
import { colors } from '@/components/theme'
import type { MoveStep } from '@/features/tag/data-access/use-move-tips'

const steps: { label: string; step: MoveStep }[] = [
  { label: 'Making the private proof', step: 'prove' },
  { label: 'Moving the tips', step: 'send' },
  { label: 'Updating your private balance', step: 'sync' },
]

export function TagUiMoveProgress({ step }: { step: MoveStep }) {
  const current = steps.findIndex((item) => item.step === step)
  const progress = ((current + 0.5) / steps.length) * 100

  return (
    <View style={styles.box}>
      <View style={styles.header}>
        <Text style={styles.title} weight={600}>
          Proving and moving...
        </Text>
        <Text color={colors.muted} size={12}>
          Step {current + 1} of {steps.length}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.bar, { width: `${progress}%` }]} />
      </View>
      <View style={styles.steps}>
        {steps.map((item, index) => (
          <View key={item.step} style={styles.step}>
            {index < current ? (
              <Ionicons color={colors.success} name="checkmark-circle" size={18} />
            ) : index === current ? (
              <View style={styles.spinner}>
                <ActivityIndicator color={colors.accentText} size={14} />
              </View>
            ) : (
              <Ionicons color={colors.faint} name="ellipse-outline" size={18} />
            )}
            <Text color={index > current ? colors.muted : colors.text} size={14} weight={index === current ? 600 : 400}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>
      <Text color={colors.muted} size={12}>
        This can take up to a minute. Keep the app open.
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.accent,
    borderRadius: 2,
    height: 4,
  },
  box: {
    backgroundColor: colors.bg,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
    padding: 16,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  spinner: {
    alignItems: 'center',
    height: 18,
    justifyContent: 'center',
    width: 18,
  },
  step: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  steps: {
    gap: 10,
  },
  title: {
    flex: 1,
  },
  track: {
    backgroundColor: colors.border,
    borderRadius: 2,
    height: 4,
    overflow: 'hidden',
  },
})

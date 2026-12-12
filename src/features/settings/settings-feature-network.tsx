import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { ListCard } from '@/components/card'
import { Notice } from '@/components/notice'
import { Screen } from '@/components/screen'
import { Label, Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { formatError } from '@/features/wallet/util/format-error'

export function SettingsFeatureNetwork() {
  const { cluster, clusters, setCluster } = useAppCluster()
  const [error, setError] = useState<string | null>(null)

  return (
    <Screen>
      <View style={styles.section}>
        <Label>Network</Label>
        <ListCard>
          {clusters.map((item, index) => {
            const selected = item.id === cluster.id

            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, disabled: !item.isEnabled }}
                disabled={!item.isEnabled}
                key={item.id}
                onPress={() => {
                  try {
                    setCluster(item.id)
                    setError(null)
                  } catch (problem) {
                    setError(formatError(problem))
                  }
                }}
                style={({ pressed }) => [
                  styles.row,
                  index < clusters.length - 1 && styles.divider,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: item.id === 'solana:mainnet' ? colors.success : colors.warning },
                  ]}
                />
                <Text style={styles.label} weight={500}>
                  {item.label}
                </Text>
                <Ionicons
                  color={selected ? colors.accent : colors.faint}
                  name={selected ? 'radio-button-on' : 'radio-button-off'}
                  size={22}
                />
              </Pressable>
            )
          })}
        </ListCard>
      </View>
      {error ? (
        <Notice kind="error" title="Can't switch">
          {error}
        </Notice>
      ) : null}
      <Notice>The private pool lives on devnet and mainnet only.</Notice>
    </Screen>
  )
}

const styles = StyleSheet.create({
  divider: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  dot: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  label: {
    flex: 1,
  },
  pressed: {
    backgroundColor: colors.raised,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    height: 64,
    paddingHorizontal: 16,
  },
  section: {
    gap: 10,
  },
})

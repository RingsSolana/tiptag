import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'

import { ListCard } from '@/components/card'
import { ListRow } from '@/components/list-row'
import { NetworkPill } from '@/components/network-pill'
import { Screen } from '@/components/screen'
import { Label, Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { KeysFeatureForget } from '@/features/keys/keys-feature-forget'
import { sprNetwork } from '@/features/spr/data-access/spr-client'

export function SettingsFeatureEntry() {
  const router = useRouter()
  const { cluster } = useAppCluster()
  const name = Constants.expoConfig?.name ?? 'Tip Tag'
  const version = Constants.expoConfig?.version ?? '1.0.0'

  return (
    <Screen fill>
      <View style={styles.section}>
        <Label>App</Label>
        <ListCard>
          <ListRow
            icon="globe-outline"
            onPress={() => router.push('/settings/network')}
            right={<NetworkPill network={sprNetwork(cluster.id)} />}
            title="Network"
          />
        </ListCard>
      </View>
      <KeysFeatureForget />
      <View style={styles.spacer} />
      <Text color={colors.faint} size={12} style={styles.version}>
        {`${name} v${version}`}
      </Text>
    </Screen>
  )
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  spacer: {
    flex: 1,
  },
  version: {
    textAlign: 'center',
  },
})

import type { NativeStackNavigationOptions } from 'expo-router/native-stack'

import { colors, fontFamily } from '@/components/theme'
import { ClusterUiNetworkPill } from '@/features/cluster/ui/cluster-ui-network-pill'

export const stackScreenOptions: NativeStackNavigationOptions = {
  contentStyle: { backgroundColor: colors.bg },
  headerRight: () => <ClusterUiNetworkPill />,
  headerShadowVisible: false,
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.text,
  headerTitleStyle: { fontFamily, fontSize: 18, fontWeight: '600' },
}

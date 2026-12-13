import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { AppIdentity } from '@wallet-ui/react-native-kit'
import { MobileWalletProvider } from '@wallet-ui/react-native-kit'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import type { PropsWithChildren, ReactNode } from 'react'

import { colors } from '@/components/theme'
import { ClusterProvider, useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { createClusterProps } from '@/features/cluster/data-access/create-cluster-props'
import { walletCache } from '@/features/wallet/data-access/wallet-session'

// Wallets show this on the connect sheet; some show the uri's host rather than the name.
const identity: AppIdentity = { name: 'Tip Tag', uri: 'https://tiptag.rings.run', icon: 'icon.png' }
const queryClient = new QueryClient()
const clusterConfig = createClusterProps()

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={{ backgroundColor: colors.bg, flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ClusterProvider store={clusterConfig.store}>
          <AppWalletProviders>{children}</AppWalletProviders>
        </ClusterProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}

function AppWalletProviders({ children }: PropsWithChildren) {
  const { cluster } = useAppCluster()

  return (
    <MobileWalletProvider cache={walletCache} cluster={cluster} identity={identity}>
      {children}
      <StatusBar style="light" />
    </MobileWalletProvider>
  )
}

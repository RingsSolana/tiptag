import type { Account } from '@wallet-ui/react-native-kit'
import { useRouter } from 'expo-router'

import { ListCard } from '@/components/card'
import { ListRow } from '@/components/list-row'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { PricesUiAttribution } from '@/features/prices/ui/prices-ui-attribution'
import { sprNetwork } from '@/features/spr/data-access/spr-client'
import { SprFeaturePrivateBalance } from '@/features/spr/spr-feature-private-balance'
import { useTags } from '@/features/tag/data-access/tag-store'
import { WalletFeatureAccount } from '@/features/wallet/wallet-feature-account'
import { WalletFeatureBalance } from '@/features/wallet/wallet-feature-balance'
import { WalletFeatureFaucet } from '@/features/wallet/wallet-feature-faucet'

export function WalletFeatureConnected({ account, disconnect }: { account: Account; disconnect: () => Promise<void> }) {
  const router = useRouter()
  const { cluster } = useAppCluster()
  const network = sprNetwork(cluster.id)
  const currency = useTags(account.address, network)[0]?.currency

  return (
    <>
      <WalletFeatureAccount account={account} disconnect={disconnect} />
      <WalletFeatureBalance account={account} />
      <SprFeaturePrivateBalance currency={currency} network={network} wallet={account.address} />
      <WalletFeatureFaucet account={account} />
      <ListCard>
        <ListRow
          icon="time-outline"
          onPress={() => router.push('/wallet/activity')}
          subtitle="Recent transactions"
          title="Activity"
        />
      </ListCard>
      <PricesUiAttribution />
    </>
  )
}

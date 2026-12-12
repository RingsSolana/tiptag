import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useRouter } from 'expo-router'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { ListCard } from '@/components/card'
import { CenterBlock } from '@/components/center-block'
import { Footnote } from '@/components/footnote'
import { ListRow } from '@/components/list-row'
import { Screen } from '@/components/screen'
import { Label } from '@/components/text'
import { colors } from '@/components/theme'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useRingsRoot } from '@/features/keys/data-access/use-rings-root'
import { KeysFeatureUnlock } from '@/features/keys/keys-feature-unlock'
import { PricesUiAttribution } from '@/features/prices/ui/prices-ui-attribution'
import { formatFiatShort } from '@/features/prices/util/format'
import { sprNetwork } from '@/features/spr/data-access/spr-client'
import { SprFeaturePrivateBalance } from '@/features/spr/spr-feature-private-balance'
import { useTags } from '@/features/tag/data-access/tag-store'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

export function TagFeatureList() {
  const router = useRouter()
  const { account } = useMobileWallet()
  const { cluster } = useAppCluster()
  const network = sprNetwork(cluster.id)
  const { isLoading, root } = useRingsRoot()
  const tags = useTags(account?.address, network)

  if (!account) {
    return (
      <Screen fill>
        <CenterBlock icon="wallet-outline" title="Your tags">
          Connect the wallet that should own your tip jars. On a Seeker that&apos;s the Seed Vault.
        </CenterBlock>
        <WalletUiConnectButton />
      </Screen>
    )
  }

  if (isLoading) {
    return (
      <Screen fill style={styles.loading}>
        <ActivityIndicator color={colors.text2} />
      </Screen>
    )
  }

  if (!root) {
    return <KeysFeatureUnlock />
  }

  if (!tags.length) {
    return (
      <Screen fill>
        <CenterBlock icon="pricetags-outline" title="No tags yet">
          A tag is a tip jar with its own private address. Show its QR code or share its link, and people tip you from
          any Solana wallet.
        </CenterBlock>
        <Button icon="add" onPress={() => router.push('/tags/new')}>
          New tag
        </Button>
      </Screen>
    )
  }

  return (
    <Screen>
      <View style={styles.section}>
        <Label>Your tags</Label>
        <ListCard>
          {tags.map((tag, index) => (
            <ListRow
              divider={index < tags.length - 1}
              icon="pricetag-outline"
              key={tag.index}
              onPress={() => router.push({ params: { index: String(tag.index) }, pathname: '/tags/[index]' })}
              subtitle={tag.amounts.map((amount) => formatFiatShort(amount, tag.currency)).join(' · ')}
              title={tag.name}
            />
          ))}
        </ListCard>
      </View>
      <Button icon="add" kind="secondary" onPress={() => router.push('/tags/new')}>
        New tag
      </Button>
      <SprFeaturePrivateBalance currency={tags[0].currency} network={network} wallet={account.address} />
      <Footnote>{cluster.label}: tags are kept per network.</Footnote>
      <PricesUiAttribution />
    </Screen>
  )
}

const styles = StyleSheet.create({
  loading: {
    justifyContent: 'center',
  },
  section: {
    gap: 10,
  },
})

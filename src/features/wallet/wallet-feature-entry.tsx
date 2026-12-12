import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { StyleSheet, View } from 'react-native'

import { Card } from '@/components/card'
import { IconCircle } from '@/components/center-block'
import { Screen } from '@/components/screen'
import { Heading, Text } from '@/components/text'
import { colors } from '@/components/theme'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { WalletFeatureConnected } from '@/features/wallet/wallet-feature-connected'

export function WalletFeatureEntry() {
  const { account, disconnect } = useMobileWallet()

  return (
    <Screen>
      {account ? (
        <WalletFeatureConnected account={account} disconnect={disconnect} />
      ) : (
        <Card style={styles.connect}>
          <IconCircle name="wallet-outline" />
          <View style={styles.copy}>
            <Heading>Connect wallet</Heading>
            <Text color={colors.text2} size={14}>
              Connect the wallet you tip from. On a Seeker that&apos;s the Seed Vault.
            </Text>
          </View>
          <WalletUiConnectButton />
        </Card>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  connect: {
    gap: 20,
    padding: 20,
  },
  copy: {
    gap: 8,
  },
})

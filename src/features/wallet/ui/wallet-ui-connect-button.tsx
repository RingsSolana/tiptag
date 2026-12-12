import { useMutation } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { Notice } from '@/components/notice'
import { formatError } from '@/features/wallet/util/format-error'
import { isWalletDeclined } from '@/features/wallet/util/is-wallet-declined'

export function WalletUiConnectButton({ children = 'Connect wallet' }: { children?: string }) {
  const { connect } = useMobileWallet()
  const connecting = useMutation({ mutationFn: () => connect() })
  const declined = connecting.isError && isWalletDeclined(connecting.error)

  return (
    <View style={styles.container}>
      {declined ? (
        <Notice kind="warning" title="Not connected">
          The wallet closed before it connected. Try again when you&apos;re ready.
        </Notice>
      ) : connecting.isError ? (
        <Notice detail={formatError(connecting.error)} kind="error" title="Not connected">
          The wallet couldn&apos;t connect.
        </Notice>
      ) : null}
      <Button busy={connecting.isPending} icon="wallet-outline" onPress={() => connecting.mutate()}>
        {children}
      </Button>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
})

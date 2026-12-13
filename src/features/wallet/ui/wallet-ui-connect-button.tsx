import { useMutation } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { Notice } from '@/components/notice'
import { listWalletApps, pinWalletApp, type WalletApp } from '@/features/wallet/data-access/wallet-apps'
import { WalletUiPicker } from '@/features/wallet/ui/wallet-ui-picker'
import { formatError } from '@/features/wallet/util/format-error'
import { isWalletDeclined } from '@/features/wallet/util/is-wallet-declined'

export function WalletUiConnectButton({ children = 'Connect wallet' }: { children?: string }) {
  const { connect } = useMobileWallet()
  const [choices, setChoices] = useState<WalletApp[] | null>(null)
  const connecting = useMutation({
    mutationFn: (wallet: WalletApp | undefined) => {
      pinWalletApp(wallet?.id ?? null)
      return connect()
    },
  })
  const declined = connecting.isError && isWalletDeclined(connecting.error)

  // With more than one wallet app, ask here once, so Android doesn't ask on every request after.
  function start() {
    const wallets = listWalletApps()
    if (wallets.length > 1) {
      setChoices(wallets)
    } else {
      connecting.mutate(wallets[0])
    }
  }

  if (choices) {
    return (
      <WalletUiPicker
        onCancel={() => setChoices(null)}
        onPick={(wallet) => {
          setChoices(null)
          connecting.mutate(wallet)
        }}
        wallets={choices}
      />
    )
  }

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
      <Button busy={connecting.isPending} icon="wallet-outline" onPress={start}>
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

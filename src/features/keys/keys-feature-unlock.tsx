import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { CenterBlock } from '@/components/center-block'
import { Notice } from '@/components/notice'
import { Screen } from '@/components/screen'
import { useRingsRoot } from '@/features/keys/data-access/use-rings-root'
import { formatError } from '@/features/wallet/util/format-error'
import { isWalletDeclined } from '@/features/wallet/util/is-wallet-declined'

export function KeysFeatureUnlock() {
  const { unlock } = useRingsRoot()

  return (
    <Screen fill>
      <CenterBlock icon="key-outline" title="Unlock your tags">
        Your wallet signs one message. It is not a transaction and costs nothing. Tip Tag turns that signature into the
        keys of your tags and of your private balance, and keeps them in this phone&apos;s secure storage.
      </CenterBlock>
      <View style={styles.actions}>
        {unlock.isError ? (
          <Notice kind="error" title="Not unlocked">
            {isWalletDeclined(unlock.error)
              ? "The wallet didn't sign. Nothing changed; try again when you're ready."
              : formatError(unlock.error)}
          </Notice>
        ) : null}
        <Button busy={unlock.isPending} onPress={() => unlock.mutate()}>
          {unlock.isPending ? 'Waiting for the wallet...' : 'Sign to unlock'}
        </Button>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  actions: {
    gap: 12,
  },
})

import Ionicons from '@expo/vector-icons/Ionicons'
import { signature } from '@solana/kit'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Account } from '@wallet-ui/react-native-kit'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Notice } from '@/components/notice'
import { Label, Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { waitForSignature } from '@/features/cluster/data-access/wait-for-signature'
import { fetchJson, RequestError } from '@/features/core/data-access/fetch-json'
import { formatError } from '@/features/wallet/util/format-error'

interface AirdropResponse {
  error?: { message: string }
  result?: string
}

export function WalletFeatureFaucet({ account }: { account: Account }) {
  const { client, cluster } = useAppCluster()
  const queryClient = useQueryClient()

  const airdrop = useMutation({
    mutationFn: async () => {
      const response = await fetchJson<AirdropResponse>('/airdrop', {
        body: JSON.stringify({ address: account.address }),
        method: 'POST',
      })
      if (!response.result) {
        throw new Error(response.error?.message ?? 'The faucet is dry right now. Try again later.')
      }
      await waitForSignature(client, signature(response.result))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['get-balance'] })
      void queryClient.invalidateQueries({ queryKey: ['pay-tokens'] })
    },
  })

  if (cluster.id !== 'solana:devnet') {
    return null
  }

  return (
    <Card>
      <View style={styles.title}>
        <Ionicons color={colors.warning} name="water-outline" size={18} />
        <Label color={colors.text2}>Test SOL</Label>
      </View>
      <Text color={colors.text2} size={13}>
        Devnet SOL is free test money. Get 0.5 SOL to try tipping, once an hour.
      </Text>
      {airdrop.isSuccess ? <Notice kind="success" title="0.5 devnet SOL is in your wallet." /> : null}
      {airdrop.error instanceof RequestError ? (
        <Notice kind="error" title="No SOL this time">
          {airdrop.error.message}
        </Notice>
      ) : airdrop.isError ? (
        <Notice detail={formatError(airdrop.error)} kind="error" title="No SOL this time">
          The faucet is busy, or you already asked this hour. Try again later.
        </Notice>
      ) : null}
      <Button
        busy={airdrop.isPending}
        disabled={airdrop.isSuccess}
        icon="water-outline"
        kind="secondary"
        onPress={() => airdrop.mutate()}
      >
        {airdrop.isPending ? 'Asking the faucet...' : 'Get devnet SOL'}
      </Button>
    </Card>
  )
}

const styles = StyleSheet.create({
  title: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
})

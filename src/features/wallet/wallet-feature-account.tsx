import Ionicons from '@expo/vector-icons/Ionicons'
import { useMutation } from '@tanstack/react-query'
import type { Account } from '@wallet-ui/react-native-kit'
import * as Clipboard from 'expo-clipboard'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Notice } from '@/components/notice'
import { Label, Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { formatError } from '@/features/wallet/util/format-error'

export function WalletFeatureAccount({ account, disconnect }: { account: Account; disconnect: () => Promise<void> }) {
  const { data: skrDomain } = useGetPrimarySkrDomain(account.address)
  const disconnecting = useMutation({ mutationFn: disconnect })
  const [copied, setCopied] = useState(false)
  const shortAddress = ellipsify(account.address, 4)

  useEffect(() => {
    if (!copied) {
      return
    }
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  return (
    <Card style={styles.card}>
      <Label>Account</Label>
      <View style={styles.identity}>
        <View style={styles.avatar}>
          {skrDomain ? (
            <Text color={colors.text2} size={16} weight={600}>
              {skrDomain.charAt(0).toUpperCase()}
            </Text>
          ) : (
            <Ionicons color={colors.text2} name="wallet-outline" size={20} />
          )}
        </View>
        <View style={styles.names}>
          <Text numberOfLines={1} size={17} tabular weight={600}>
            {skrDomain ?? shortAddress}
          </Text>
          <Text color={colors.muted} numberOfLines={1} size={13} tabular>
            {skrDomain ? shortAddress : (account.label ?? 'Mobile wallet')}
          </Text>
        </View>
      </View>
      {disconnecting.isError ? (
        <Notice kind="error" title="Still connected">
          {formatError(disconnecting.error)}
        </Notice>
      ) : null}
      <View style={styles.actions}>
        <Button
          height={48}
          icon={copied ? 'checkmark' : 'copy-outline'}
          kind="secondary"
          onPress={() => void Clipboard.setStringAsync(account.address).then(() => setCopied(true))}
          style={styles.action}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button
          busy={disconnecting.isPending}
          height={48}
          icon="log-out-outline"
          kind="secondary"
          onPress={() => disconnecting.mutate()}
          style={styles.action}
        >
          Disconnect
        </Button>
      </View>
    </Card>
  )
}

const styles = StyleSheet.create({
  action: {
    flex: 1,
    paddingHorizontal: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.strong,
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  card: {
    gap: 14,
  },
  identity: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  names: {
    flex: 1,
    gap: 2,
  },
})

import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Screen } from '@/components/screen'
import { Heading, Label, Text } from '@/components/text'
import { TextField } from '@/components/text-field'
import { colors } from '@/components/theme'
import { PayUiScanArt } from '@/features/pay/ui/pay-ui-scan-art'
import { PricesUiAttribution } from '@/features/prices/ui/prices-ui-attribution'
import { parseTagLink, tagLinkParams, type TagLink } from '@/features/tag/util/tag-link'
import { WalletFeatureFaucet } from '@/features/wallet/wallet-feature-faucet'

export function PayFeatureEntry() {
  const router = useRouter()
  const { account } = useMobileWallet()

  function openTag(tag: TagLink) {
    router.push({ params: tagLinkParams(tag), pathname: '/pay' })
  }

  return (
    <Screen>
      <Card style={styles.hero}>
        <PayUiScanArt />
        <View style={styles.copy}>
          <Heading style={styles.center}>Scan a Tip Tag</Heading>
          <Text color={colors.text2} size={14} style={styles.center}>
            Point the camera at a Tip Tag QR code and its tip screen opens. A Tip Tag link opens it too.
          </Text>
        </View>
        <Button icon="qr-code-outline" onPress={() => router.push('/scan')} style={styles.stretch}>
          Scan a QR code
        </Button>
      </Card>
      <PayFeatureLink onOpen={openTag} />
      {account ? <WalletFeatureFaucet account={account} /> : null}
      <PricesUiAttribution />
    </Screen>
  )
}

function PayFeatureLink({ onOpen }: { onOpen(tag: TagLink): void }) {
  const [link, setLink] = useState('')
  const [error, setError] = useState<string | null>(null)

  function open() {
    if (!link.trim()) {
      setError('Paste a Tip Tag link first.')
      return
    }
    const tag = parseTagLink(link)
    if (tag) {
      onOpen(tag)
    } else {
      setError("That isn't a Tip Tag link.")
    }
  }

  return (
    <View style={styles.link}>
      <Label>Got a link?</Label>
      <View style={styles.linkRow}>
        <TextField
          autoCapitalize="none"
          autoCorrect={false}
          containerStyle={styles.flex}
          error={error}
          onChangeText={(value) => {
            setLink(value)
            setError(null)
          }}
          onSubmitEditing={open}
          placeholder="Paste the link"
          returnKeyType="go"
          value={link}
        />
        <Button kind="secondary" onPress={open} style={styles.open}>
          Open
        </Button>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  center: {
    textAlign: 'center',
  },
  copy: {
    alignItems: 'center',
    gap: 8,
  },
  flex: {
    flex: 1,
  },
  hero: {
    alignItems: 'center',
    gap: 16,
    padding: 20,
  },
  link: {
    gap: 8,
  },
  linkRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 8,
  },
  open: {
    paddingHorizontal: 0,
    width: 96,
  },
  stretch: {
    alignSelf: 'stretch',
  },
})

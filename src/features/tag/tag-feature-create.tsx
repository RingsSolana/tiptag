import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { Chip } from '@/components/chip'
import { Screen } from '@/components/screen'
import { Label, Text } from '@/components/text'
import { TextField } from '@/components/text-field'
import { colors } from '@/components/theme'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { formatFiatShort } from '@/features/prices/util/format'
import { sprNetwork } from '@/features/spr/data-access/spr-client'
import { addTag } from '@/features/tag/data-access/tag-store'
import { CURRENCIES, parseAmounts } from '@/features/tag/util/currencies'

const CURRENCY_ROWS = [CURRENCIES.slice(0, 4), CURRENCIES.slice(4)]

export function TagFeatureCreate() {
  const router = useRouter()
  const { account } = useMobileWallet()
  const { cluster } = useAppCluster()
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState<string>('usd')
  const [amountsText, setAmountsText] = useState('')
  const amounts = parseAmounts(amountsText)
  const canCreate = !!account && name.trim().length > 0 && amounts.length > 0

  function create() {
    if (!account) {
      return
    }
    const tag = addTag(account.address, sprNetwork(cluster.id), { amounts, currency, name: name.trim() })
    router.replace({ params: { index: String(tag.index) }, pathname: '/tags/[index]' })
  }

  return (
    <Screen style={styles.form}>
      <TextField
        label="Name on the tip screen"
        maxLength={32}
        onChangeText={setName}
        placeholder="Maya's coffee cart"
        value={name}
      />

      <View style={styles.section}>
        <Label>Currency</Label>
        {CURRENCY_ROWS.map((row) => (
          <View key={row[0]} style={styles.chips}>
            {row.map((code) => (
              <Chip key={code} onPress={() => setCurrency(code)} selected={code === currency}>
                {code.toUpperCase()}
              </Chip>
            ))}
          </View>
        ))}
      </View>

      <TextField
        hint={
          amounts.length ? (
            <View style={styles.preview}>
              <Text color={colors.muted} size={13}>
                Shows as
              </Text>
              <Text size={13} tabular weight={600}>
                {amounts.map((amount) => formatFiatShort(amount, currency)).join(' · ')}
              </Text>
            </View>
          ) : (
            'Up to three amounts, separated by commas.'
          )
        }
        keyboardType="numbers-and-punctuation"
        label="Suggested amounts"
        onChangeText={setAmountsText}
        placeholder="2, 5, 10"
        value={amountsText}
      />

      <Button disabled={!canCreate} onPress={create}>
        Create tag
      </Button>
      <Text color={colors.muted} size={12}>
        Each tag gets its own private address, made from your wallet&apos;s signature, so the tip screen never shows
        your wallet. Moving tips out links the tag to where they go.
      </Text>
    </Screen>
  )
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    gap: 8,
  },
  form: {
    gap: 24,
  },
  preview: {
    flexDirection: 'row',
    gap: 6,
  },
  section: {
    gap: 8,
  },
})

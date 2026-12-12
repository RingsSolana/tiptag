import Ionicons from '@expo/vector-icons/Ionicons'
import { Alert, StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Text } from '@/components/text'
import { colors } from '@/components/theme'
import { useRingsRoot } from '@/features/keys/data-access/use-rings-root'

export function KeysFeatureForget() {
  const { lock, root } = useRingsRoot()

  if (!root) {
    return null
  }

  return (
    <Card>
      <View style={styles.title}>
        <Ionicons color={colors.text2} name="key-outline" size={18} />
        <Text size={18} weight={600}>
          Tag keys
        </Text>
      </View>
      <View style={styles.status}>
        <Ionicons color={colors.success} name="lock-open-outline" size={16} />
        <Text color={colors.success} size={14} weight={600}>
          Unlocked on this phone.
        </Text>
      </View>
      <Text color={colors.text2} size={13}>
        Forgetting them changes nothing on chain; your wallet can unlock them again any time.
      </Text>
      <Button
        busy={lock.isPending}
        icon="key-outline"
        kind="danger"
        onPress={() =>
          Alert.alert('Forget the keys on this phone?', 'You will sign with your wallet again to see your tags.', [
            { style: 'cancel', text: 'Cancel' },
            { onPress: () => lock.mutate(), style: 'destructive', text: 'Forget' },
          ])
        }
      >
        Forget keys
      </Button>
    </Card>
  )
}

const styles = StyleSheet.create({
  status: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  title: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
})
